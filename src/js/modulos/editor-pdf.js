/* ======================================================================
   Editor de PDF
   (somente declarações de função: carregadas antes de tudo, como o
   hoisting do script original)
   ====================================================================== */

function peGet(o, p) { return p.split('.').reduce(function (a, k) { return a == null ? a : a[k]; }, o); }

function peSet(o, p, v) { const k = p.split('.'); const l = k.pop(); const t = k.reduce(function (a, x) { return a[x]; }, o); t[l] = v; }

function peRgb(h) {
  h = String(h || '#111111').replace('#', '');
  if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
  const n = parseInt(h, 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function peLimpa(v) { v = String(v == null ? '' : v).trim(); return v === '---' ? '' : v; }

function pdfEdRotulos() {
  const p = (typeof dadosOficina !== 'undefined' && dadosOficina && dadosOficina.profissao) || 'pintor';
  if (p === 'eletricista') return { secao: 'DADOS DA OBRA', placa: 'IDENTIFICAÇÃO', modelo: 'EDIFÍCIO', ano: 'ÁREA m²', cor: 'TIPO DE INSTALAÇÃO' };
  if (p === 'mecanico') return { secao: 'VEÍCULO', placa: 'PLACA', modelo: 'MODELO / MOTORIZAÇÃO', ano: 'ANO', cor: 'QUILOMETRAGEM' };
  return { secao: 'VEÍCULO', placa: 'PLACA', modelo: 'MODELO', ano: 'ANO', cor: 'COR' };
}

function pdfEdCfgKey() { return 'pdfed_cfg_' + ((typeof usuarioAtualId !== 'undefined' && usuarioAtualId) ? usuarioAtualId : 'anon'); }

function pdfEdEstadoInicial() {
  const o = (typeof dadosOficina !== 'undefined' && dadosOficina) || {};
  let cfg = {};
  try { cfg = JSON.parse(localStorage.getItem(pdfEdCfgKey()) || '{}'); } catch (e) {}
  return {
    titulo: cfg.titulo || 'ORÇAMENTO',
    cor: cfg.cor || '#111111',
    logo: cfg.logo !== false,
    emp: { nome: o.nome || 'ALDINEICAR', cnpj: o.cnpj || '', end: o.end || '', cep: o.cep || '', fone: o.fone || '', email: o.email || '', pix: o.pix || '' },
    data: new Date().toLocaleDateString('pt-BR'),
    cli: { nome: '', end: '', tel: '', cidade: '' },
    vei: { modelo: '', placa: '', ano: '', cor: '', avaliador: '' },
    servico: '',
    itens: [{ desc: '', valor: '' }],
    totalAuto: true, totalManual: '',
    obs: cfg.obs != null ? cfg.obs : 'ORÇAMENTO VÁLIDO POR 30 DIAS',
    assinatura: cfg.assinatura !== false,
    pix: { ativo: cfg.pixAtivo !== false && !!peLimpa(o.pix), chave: o.pix || '', cidade: cfg.pixCidade || 'SATIRO DIAS' } };
}

function pdfEdTotal(s) {
  if (!s.totalAuto) return parseFloat(String(s.totalManual).replace(',', '.')) || 0;
  return (s.itens || []).reduce(function (a, i) { return a + (parseFloat(String(i.valor).replace(',', '.')) || 0); }, 0);
}

function pdfEdOpcoesFonte() {
  let h = '<option value="">Escolha um serviço ou cliente…</option><option value="branco">📄 Documento em branco</option>';
  let g1 = '';
  (historico || []).forEach(function (it, i) {
    if (!it) return;
    if (it.tipo_registro === 'VENDA_DIRETA_BALCAO' || it.tipo_registro === 'LOJA_VIRTUAL') return;
    const c = it.cliente || {}, v = it.veiculo || {};
    const val = parseFloat(it.totalCobrado) || parseFloat(it.servico_preco) || 0;
    g1 += '<option value="h:' + i + '">' + appEsc((c.nome || 'Sem nome') + ' — ' + (peLimpa(v.tipo_servico) || it.servico_nome || 'serviço') + (val > 0 ? ' — ' + appBRL(val) : '')) + '</option>';
  });
  if (g1) h += '<optgroup label="Serviços e orçamentos">' + g1 + '</optgroup>';
  let g2 = '';
  (clientes || []).forEach(function (c, i) { if (c && c.nome) g2 += '<option value="c:' + i + '">' + appEsc(c.nome) + '</option>'; });
  if (g2) h += '<optgroup label="Clientes">' + g2 + '</optgroup>';
  return h;
}

function pdfEdCarregarFonte(val) {
  const s = window.__pdfEd;
  if (!s || !val) return;
  s.cli = { nome: '', end: '', tel: '', cidade: '' };
  s.vei = { modelo: '', placa: '', ano: '', cor: '', avaliador: '' };
  s.servico = ''; s.itens = [{ desc: '', valor: '' }]; s.totalAuto = true; s.totalManual = '';
  s.data = new Date().toLocaleDateString('pt-BR');
  if (val.indexOf('h:') === 0) {
    const it = (historico || [])[parseInt(val.slice(2), 10)];
    if (it) {
      const c = it.cliente || {}, v = it.veiculo || {};
      s.cli = { nome: peLimpa(c.nome), end: peLimpa(c.endereco), tel: peLimpa(c.tel), cidade: peLimpa(c.cidade) };
      s.vei = { modelo: peLimpa(v.modelo), placa: peLimpa(v.placa), ano: peLimpa(v.ano), cor: peLimpa(v.cor), avaliador: peLimpa(v.avaliador) };
      s.servico = peLimpa(v.tipo_servico) || peLimpa(it.servico_nome);
      const total = parseFloat(it.totalCobrado) || parseFloat(it.servico_preco) || 0;
      s.itens = [{ desc: s.servico || 'Serviço', valor: total > 0 ? String(total) : '' }];
      s.data = String(it.data || '').split(' ')[0].replace(',', '') || s.data;
    }
  } else if (val.indexOf('c:') === 0) {
    const c = (clientes || [])[parseInt(val.slice(2), 10)];
    if (c) s.cli = { nome: peLimpa(c.nome), end: peLimpa(c.endereco), tel: peLimpa(c.tel), cidade: peLimpa(c.cidade) };
  }
  pdfEdPreencher();
  pdfEdPreview();
}

function pdfEdForm() {
  const R = pdfEdRotulos();
  const campo = function (id, lab, tipo, ph) {
    return '<div><label class="pe-lab" for="' + id + '">' + lab + '</label><input class="pe-in" id="' + id + '" type="' + (tipo || 'text') + '"' + (ph ? ' placeholder="' + ph + '"' : '') + '></div>';
  };
  const ehObra = R.secao !== 'VEÍCULO';
  // Lista que abre e fecha: cada seção mostra um resumo do que já foi preenchido
  const painel = function (k, titulo, ajuda, corpo) {
    return '<section class="pe-painel" data-pe="' + k + '"><button type="button" class="pe-cab" aria-expanded="false" onclick="pdfEdIrSecao(\'' + k + '\')">'
      + '<span><strong>' + titulo + '</strong><span class="pe-res" id="pe-res-' + k + '"></span></span><b class="pe-seta" aria-hidden="true">+</b></button>'
      + '<div class="pe-sec-body">' + (ajuda ? '<p class="pe-ajuda">' + ajuda + '</p>' : '') + corpo + '</div></section>';
  };
  const origem = '<select class="pe-in pe-origem" id="pe-fonte" aria-label="Preencher com os dados de um serviço ou cliente" onchange="pdfEdCarregarFonte(this.value)">' + pdfEdOpcoesFonte() + '</select>';
  const secoes = {};
  secoes.doc = painel('doc', 'Aparência do documento', 'Título, data e cor que aparecem no topo do PDF.',
      campo('pe-titulo', 'Título do documento', 'text', 'ORÇAMENTO') + campo('pe-data', 'Data', 'text')
      + '<div><label class="pe-lab" for="pe-cor">Cor de destaque</label><input class="pe-in" id="pe-cor" type="color"></div>'
      + '<label class="pe-chk"><input class="pe-in" id="pe-logo" type="checkbox"> Mostrar a logo da oficina</label>')
  ;
  secoes.cli = painel('cli', 'Dados do cliente', '',
      campo('pe-cli-nome', 'Nome', 'text') + campo('pe-cli-tel', 'Telefone', 'text') + campo('pe-cli-end', 'Endereço', 'text') + campo('pe-cli-cidade', 'Cidade', 'text'))
  ;
  secoes.vei = painel('vei', ehObra ? 'Dados da obra' : 'Dados do veículo', '',
      campo('pe-vei-modelo', R.modelo, 'text') + campo('pe-vei-placa', R.placa, 'text') + campo('pe-vei-ano', R.ano, 'text') + campo('pe-vei-cor', R.cor, 'text') + campo('pe-vei-avaliador', 'Avaliador', 'text'))
  ;
  secoes.serv = painel('serv', 'Serviço e valores', 'Descreva o serviço, adicione os itens e confira o total.',
      '<div><label class="pe-lab" for="pe-servico">Serviço a ser realizado</label><textarea class="pe-in" id="pe-servico" rows="2"></textarea></div>'
      + '<label class="pe-lab">Itens (descrição e valor)</label><div id="pe-itens" style="display:grid;gap:6px"></div>'
      + '<button type="button" class="pe-btn" onclick="pdfEdAddItem()">＋ Adicionar item</button>'
      + '<label class="pe-chk"><input class="pe-in" id="pe-total-auto" type="checkbox"> Total = soma dos itens</label>'
      + '<div id="pe-total-manual-box">' + campo('pe-total-manual', 'Total manual (R$)', 'number') + '</div>'
      + '<div class="pe-soma" id="pe-soma"></div>')
  ;
  secoes.pix = painel('pix', 'Pagamento por PIX', 'O QR Code é gerado com o total do documento.',
      '<label class="pe-chk"><input class="pe-in" id="pe-pix-ativo" type="checkbox"> Incluir QR Code PIX no PDF</label>'
      + campo('pe-pix-chave', 'Chave PIX', 'text', 'CPF, CNPJ, e-mail, telefone ou aleatória')
      + campo('pe-pix-cidade', 'Cidade do recebedor', 'text')
      + '<div class="pe-soma" id="pe-pix-aviso" style="text-align:left"></div>'
      + '<button type="button" class="pe-btn" onclick="pdfEdCopiarPix()">📋 Copiar código PIX (copia e cola)</button>')
  ;
  secoes.obs = painel('obs', 'Observações e assinatura', '',
      '<label class="pe-lab" for="pe-obs">Observações</label><textarea class="pe-in" id="pe-obs" rows="3"></textarea>'
      + '<label class="pe-chk"><input class="pe-in" id="pe-assin" type="checkbox"> Linha de assinatura do cliente</label>')
  ;
  secoes.emp = painel('emp', 'Dados da empresa', 'Valem só para este PDF e não alteram o cadastro da oficina.',
      campo('pe-emp-nome', 'Nome', 'text') + campo('pe-emp-cnpj', 'CNPJ / CPF', 'text') + campo('pe-emp-end', 'Endereço', 'text') + campo('pe-emp-cep', 'CEP', 'text')
      + campo('pe-emp-fone', 'Telefone', 'text') + campo('pe-emp-email', 'E-mail', 'text') + campo('pe-emp-pix', 'PIX (texto do cabeçalho)', 'text'))
  ;
  return origem + ['cli', 'vei', 'serv', 'pix', 'obs', 'doc', 'emp'].map(function (k) { return secoes[k]; }).join('')
    + '<div class="pe-acoes"><div class="pe-total-rodape"><span>Total do documento</span><strong id="pe-total-rodape"></strong></div>'
    + '<button type="button" class="pe-btn" onclick="pdfEdSalvarPadrao()">Salvar padrão</button>'
    + '<button type="button" class="pe-btn pe-btn-red" onclick="pdfEdBaixar()">Baixar PDF</button></div>';
}

// Abre a seção escolhida e fecha as outras; tocar na que está aberta fecha
function pdfEdIrSecao(k) {
  const f = document.getElementById('pe-form'); if (!f) return;
  const alvo = f.querySelector('.pe-painel[data-pe="' + k + '"]');
  const abrir = !!alvo && !alvo.classList.contains('ativo');
  window.__peSec = abrir ? k : '';
  f.querySelectorAll('.pe-painel').forEach(function (p) {
    const on = abrir && p === alvo;
    p.classList.toggle('ativo', on);
    p.querySelector('.pe-cab').setAttribute('aria-expanded', on ? 'true' : 'false');
    p.querySelector('.pe-seta').textContent = on ? '−' : '+';
  });
  if (abrir) {
    const topo = alvo.getBoundingClientRect().top - f.getBoundingClientRect().top;
    if (topo < 0) f.scrollTop += topo - 4;
  }
}

function pdfEdResumos(s, total) {
  const junta = function (lista, vazio) { return lista.map(peLimpa).filter(Boolean).join(' · ') || vazio; };
  const n = (s.itens || []).filter(function (i) { return peLimpa(i.desc) || peLimpa(i.valor); }).length;
  const textos = {
    cli: junta([s.cli.nome, s.cli.tel], 'Toque para preencher'),
    vei: junta([s.vei.modelo, s.vei.placa], 'Toque para preencher'),
    serv: (n === 1 ? '1 item' : n + ' itens') + ' · ' + appBRL(total),
    pix: s.pix.ativo ? 'QR Code ligado' : 'QR Code desligado',
    obs: junta([s.obs, s.assinatura ? 'com assinatura' : ''], 'Sem observações'),
    doc: junta([s.titulo, s.logo ? 'com logo' : 'sem logo'], ''),
    emp: junta([s.emp.nome, s.emp.fone], 'Toque para preencher')
  };
  Object.keys(textos).forEach(function (k) { const el = document.getElementById('pe-res-' + k); if (el) el.textContent = textos[k]; });
  const t = document.getElementById('pe-total-rodape'); if (t) t.textContent = appBRL(total);
}

function pdfEdRenderItens() {
  const s = window.__pdfEd; const box = document.getElementById('pe-itens'); if (!box || !s) return;
  box.innerHTML = s.itens.map(function (it, i) {
    return '<div class="pe-item"><input class="pe-in pe-i-desc" placeholder="Descrição" value="' + appEsc(it.desc) + '">'
      + '<input class="pe-in pe-i-val" type="number" step="0.01" inputmode="decimal" placeholder="Valor" value="' + appEsc(it.valor) + '">'
      + '<button type="button" class="pe-x" title="Remover" onclick="pdfEdRemItem(' + i + ')">✕</button></div>';
  }).join('');
}

function pdfEdAddItem() { pdfEdTudo(); window.__pdfEd.itens.push({ desc: '', valor: '' }); pdfEdRenderItens(); pdfEdPreview(); }

function pdfEdRemItem(i) {
  pdfEdTudo();
  const s = window.__pdfEd; s.itens.splice(i, 1);
  if (!s.itens.length) s.itens.push({ desc: '', valor: '' });
  pdfEdRenderItens(); pdfEdPreview();
}

function pdfEdPreencher() {
  const s = window.__pdfEd; if (!s) return;
  PE_CAMPOS.forEach(function (c) { const el = document.getElementById(c[0]); if (el) el.value = peGet(s, c[1]) == null ? '' : peGet(s, c[1]); });
  PE_CHECKS.forEach(function (c) { const el = document.getElementById(c[0]); if (el) el.checked = !!peGet(s, c[1]); });
  pdfEdRenderItens();
  pdfEdToggleTotal();
}

function pdfEdToggleTotal() {
  const a = document.getElementById('pe-total-auto'), b = document.getElementById('pe-total-manual-box');
  if (a && b) b.style.display = a.checked ? 'none' : '';
}

// Lê tudo que está na tela para o estado e redesenha a prévia
function pdfEdTudo(semPreview) {
  const s = window.__pdfEd; if (!s || !document.getElementById('pe-titulo')) return;
  PE_CAMPOS.forEach(function (c) { const el = document.getElementById(c[0]); if (el) peSet(s, c[1], el.value); });
  PE_CHECKS.forEach(function (c) { const el = document.getElementById(c[0]); if (el) peSet(s, c[1], el.checked); });
  const descs = document.querySelectorAll('#pe-itens .pe-i-desc'), vals = document.querySelectorAll('#pe-itens .pe-i-val');
  if (descs.length) s.itens = Array.prototype.map.call(descs, function (d, i) { return { desc: d.value, valor: vals[i] ? vals[i].value : '' }; });
  pdfEdToggleTotal();
  if (!semPreview) pdfEdPreview();
}

function pdfEdPreview() {
  const s = window.__pdfEd, box = document.getElementById('pe-papel'); if (!s || !box) return;
  const R = pdfEdRotulos(), e = appEsc, cor = e(s.cor);
  const logo = (typeof dadosOficina !== 'undefined' && dadosOficina && dadosOficina.logoBase64) || '';
  const L = function (rot, v) { return '<div style="font-size:13px;margin-bottom:5px"><span>' + e(rot) + ': </span>' + e(peLimpa(v) || '---') + '</div>'; };
  const empLinhas = [['CNPJ/CPF', s.emp.cnpj], ['END', s.emp.end], ['CEP', s.emp.cep], ['FONE', s.emp.fone], ['EMAIL', s.emp.email], ['PIX', s.emp.pix]]
    .filter(function (a) { return peLimpa(a[1]); })
    .map(function (a) { return '<div style="font-size:12px;color:#3c3c3c">' + a[0] + ': ' + e(a[1]) + '</div>'; }).join('');
  const itens = (s.itens || []).filter(function (i) { return peLimpa(i.desc) || peLimpa(i.valor); });
  const tabela = itens.length
    ? '<table style="width:100%;border-collapse:collapse;margin-top:14px;font-size:13px"><thead><tr><th style="background:' + cor + ';color:#fff;text-align:left;padding:7px 8px">DESCRIÇÃO</th><th style="background:' + cor + ';color:#fff;text-align:right;padding:7px 8px;width:140px">VALOR (R$)</th></tr></thead><tbody>'
    + itens.map(function (i) { const v = parseFloat(String(i.valor).replace(',', '.')); return '<tr><td style="padding:7px 8px;border-bottom:1px solid #ddd;white-space:pre-wrap">' + e(i.desc) + '</td><td style="padding:7px 8px;border-bottom:1px solid #ddd;text-align:right">' + (isNaN(v) ? '' : v.toFixed(2).replace('.', ',')) + '</td></tr>'; }).join('')
    + '</tbody></table>' : '';
  const total = pdfEdTotal(s);
  let qrHtml = '';
  const payPix = pdfEdPixPayload(s);
  if (payPix) {
    const qrc = pdfEdQrSync(payPix);
    const imgQr = qrc ? '<img src="' + qrc + '" style="width:150px;height:150px;display:block">' : '<div style="width:150px;height:150px;background:#f3f4f6;display:flex;align-items:center;justify-content:center;font-size:10px;color:#777;text-align:center;padding:6px">QR não gerado</div>';
    qrHtml = '<div style="margin:18px 0;border:1.5px solid ' + cor + ';padding:12px 16px;display:flex;align-items:center;gap:16px">' + imgQr
      + '<div style="flex:1;min-width:0"><div style="font-weight:700;font-size:15px">PAGUE VIA PIX</div><div style="font-size:11px;color:#555;margin:3px 0 6px">Escaneie o QR Code com o aplicativo do seu banco</div>'
      + '<div style="font-size:9.5px;color:#777;word-break:break-all">Chave: ' + e(s.pix.chave) + '</div></div>'
      + '<div style="text-align:right;flex:0 0 auto"><div style="font-size:12px;color:#555">TOTAL</div><div style="font-size:24px;font-weight:700">' + appBRL(total) + '</div></div></div>';
  }
  box.innerHTML =
    '<div style="display:flex;justify-content:space-between;gap:16px">'
    + '<div style="display:flex;gap:16px;align-items:flex-start">'
    + ((s.logo && logo) ? '<div style="width:170px;height:76px;flex:0 0 170px"><img src="' + logo + '" style="max-width:170px;max-height:76px;object-fit:contain"></div>' : '')
    + '<div><div style="font-size:21px;font-weight:700;margin-bottom:4px">' + e(String(s.emp.nome || '').toUpperCase()) + '</div>' + empLinhas + '</div></div>'
    + '<div style="font-size:14px;font-weight:700;white-space:nowrap">' + e(s.data) + '</div></div>'
    + '<div style="border-top:1px solid #c8c8c8;margin:16px 0"></div>'
    + '<div style="text-align:center;margin-bottom:20px"><span style="display:inline-block;border:2.5px solid ' + cor + ';color:' + cor + ';padding:8px 24px;font-size:17px;font-weight:700">' + e(s.titulo) + '</span></div>'
    + '<div style="display:flex;gap:30px"><div style="flex:1"><div style="font-weight:700;font-size:15px;border-bottom:1px solid #000;padding-bottom:3px;margin-bottom:8px">' + e(R.secao) + '</div>'
    + L(R.modelo, s.vei.modelo) + L(R.placa, s.vei.placa) + L(R.ano, s.vei.ano) + L(R.cor, s.vei.cor) + L('AVALIADOR', s.vei.avaliador) + '</div>'
    + '<div style="flex:1"><div style="font-weight:700;font-size:15px;border-bottom:1px solid #000;padding-bottom:3px;margin-bottom:8px">CLIENTE</div>'
    + L('NOME', s.cli.nome) + L('ENDEREÇO', s.cli.end) + L('TEL', s.cli.tel) + L('CIDADE', s.cli.cidade) + '</div></div>'
    + '<div style="margin-top:14px;font-weight:700;font-size:14px">SERVIÇO A SER REALIZADO:</div>'
    + '<div style="font-size:13px;white-space:pre-wrap;margin-top:4px">' + e(String(peLimpa(s.servico) || '---').toUpperCase()) + '</div>'
    + tabela
    + (qrHtml ? '' : '<div style="text-align:center;margin:22px 0"><div style="display:inline-block;width:300px;border:1.5px solid ' + cor + ';padding:8px"><div style="font-size:12px;color:#555">TOTAL R$</div><div style="font-size:22px;font-weight:700">' + appBRL(total) + '</div></div></div>')
    + qrHtml + '<div style="border:1px solid #000;padding:9px 11px;min-height:60px"><div style="font-weight:700;font-size:12px;margin-bottom:5px">OBSERVAÇÕES</div><div style="font-size:12px;white-space:pre-wrap">' + e(s.obs) + '</div></div>'
    + (s.assinatura ? '<div style="margin:55px auto 0;width:340px;border-top:1px solid #000;text-align:center;padding-top:6px;font-size:12px;font-weight:700">ASSINATURA DO CLIENTE</div>' : '');
  pdfEdResumos(s, total);
  const som = document.getElementById('pe-soma');
  if (som) som.textContent = 'Total do documento: ' + appBRL(total);
  const avPix = document.getElementById('pe-pix-aviso');
  if (avPix) avPix.textContent = !s.pix.ativo ? '' : (!peLimpa(s.pix.chave) ? '⚠️ Informe a chave PIX.' : (total <= 0 ? '⚠️ O QR Code aparece quando o total for maior que zero.' : (pdfEdQrSync(payPix) ? '✓ QR Code gerado com o valor de ' + appBRL(total) : '⚠️ Não foi possível gerar o QR Code: ' + (window.__peQrMotivo || 'erro desconhecido'))));
  pdfEdEscala();
}

function pdfEdEscala() {
  const wrap = document.getElementById('pe-prev-wrap'), papel = document.getElementById('pe-papel');
  if (!wrap || !papel) return;
  const w = wrap.clientWidth;
  if (!w) return;
  const sc = Math.min(1, w / 794);
  papel.style.transform = 'scale(' + sc + ')';
  wrap.style.height = (papel.offsetHeight * sc) + 'px';
}

function pdfEdAba(qual) {
  const g = document.getElementById('pe-grid'); if (!g) return;
  g.classList.toggle('show-pv', qual === 'pv');
  const a = document.getElementById('pe-tab-ed'), b = document.getElementById('pe-tab-pv');
  if (a) a.classList.toggle('ativo', qual !== 'pv');
  if (b) b.classList.toggle('ativo', qual === 'pv');
  const ver = document.getElementById('pe-ver');
  if (ver) ver.textContent = qual === 'pv' ? '← Editar' : 'Ver PDF';
  if (qual === 'pv') setTimeout(pdfEdEscala, 30);
}

function pdfEdAbrir() {
  peEstilosV2();
  if (typeof svGarantirEstilos === 'function') svGarantirEstilos();
  appGarantirEstilosExtra();
  const aba = document.getElementById('aba-pdfeditor'); if (!aba) return;
  if (!window.__pdfEd) window.__pdfEd = pdfEdEstadoInicial();
  aba.innerHTML = '<div class="page-head"><div class="page-head-text"><h2>📝 Editor de PDF</h2>'
    + '<p style="font-size:13px;color:var(--muted);margin-top:4px">Abra só a parte que quer mudar.</p></div>'
    + '<button type="button" class="pe-btn" id="pe-ver" onclick="pdfEdAba(document.getElementById(\'pe-grid\').classList.contains(\'show-pv\') ? \'ed\' : \'pv\')">Ver PDF</button></div>'
    + '<div class="pe-grid" id="pe-grid"><div class="pe-form-col" id="pe-form">' + pdfEdForm() + '</div>'
    + '<div class="pe-prev-col"><div id="pe-prev-wrap"><div class="pe-papel" id="pe-papel"></div></div></div></div>';
  const form = document.getElementById('pe-form');
  form.addEventListener('toggle', function (ev) { var d = ev.target; if (!d || !d.classList || !d.classList.contains('pe-sec') || !d.open) return; form.querySelectorAll('details.pe-sec').forEach(function (o) { if (o !== d) o.open = false; }); try { d.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {} }, true);
  form.addEventListener('input', function () { pdfEdTudo(); });
  form.addEventListener('change', function () { pdfEdTudo(); });
    pdfEdPreencher();
  pdfEdPreview();
  { const sec = window.__peSec == null ? 'cli' : window.__peSec; if (sec) pdfEdIrSecao(sec); }
  setTimeout(pdfEdEscala, 50);
}

function pdfEdSalvarPadrao() {
  pdfEdTudo();
  const s = window.__pdfEd;
  try { localStorage.setItem(pdfEdCfgKey(), JSON.stringify({ titulo: s.titulo, cor: s.cor, logo: s.logo, obs: s.obs, assinatura: s.assinatura, pixAtivo: !!(s.pix && s.pix.ativo), pixCidade: s.pix && s.pix.cidade })); } catch (e) {}
  if (typeof mostrarToast === 'function') mostrarToast('Padrão salvo! Os próximos PDFs já começam assim.', 'sucesso');
}

function pdfEdDesenhar(s, qrUrl, k) {
  const doc = new window.jspdf.jsPDF('p', 'mm', 'a4');
  const cor = peRgb(s.cor), R = pdfEdRotulos();
  const T = function (v) { return String(v == null ? '' : v); };
  const g = function (v) { return v * k; };
  const fs = function (n) { return n * Math.max(k, 0.85); };
  const LH = 4.8 * k;
  const BASE = 287;
  let y = k < 1 ? 11 : 15;
  const chk = function (h) { if (y + h > BASE) { doc.addPage(); y = 15; } };
  const total = pdfEdTotal(s);
  const logo = (typeof dadosOficina !== 'undefined' && dadosOficina && dadosOficina.logoBase64) || '';
  let x0 = 15, logoH = 0;
  if (s.logo && logo) {
    try {
      const p = doc.getImageProperties(logo), esc = Math.max(k, 0.8), r = Math.min(45 * esc / p.width, 20 * esc / p.height);
      doc.addImage(logo, /^data:image\/jpe?g/i.test(logo) ? 'JPEG' : 'PNG', 15, y, p.width * r, p.height * r);
      x0 = 65; logoH = 22 * esc;
    } catch (e) {}
  }
  doc.setFont('Helvetica', 'bold').setFontSize(fs(16)).setTextColor(0, 0, 0);
  doc.text(T(s.emp.nome).toUpperCase(), x0, y + 5);
  doc.setFont('Helvetica', 'normal').setFontSize(fs(9)).setTextColor(60, 60, 60);
  let ly = y + 10;
  [['CNPJ/CPF', s.emp.cnpj], ['END', s.emp.end], ['CEP', s.emp.cep], ['FONE', s.emp.fone], ['EMAIL', s.emp.email], ['PIX', s.emp.pix]].forEach(function (a) {
    if (!peLimpa(a[1])) return;
    doc.splitTextToSize(a[0] + ': ' + T(a[1]), 190 - x0 - 25).forEach(function (l) { doc.text(l, x0, ly); ly += 4 * k; });
  });
  doc.setFont('Helvetica', 'bold').setFontSize(fs(10)).setTextColor(0, 0, 0);
  doc.text(T(s.data), 195, y + 5, { align: 'right' });
  y = Math.max(y + logoH, ly) + g(3);
  doc.setDrawColor(200, 200, 200).setLineWidth(0.2).line(15, y, 195, y); y += g(7);

  doc.setFont('Helvetica', 'bold').setFontSize(fs(12));
  const tw = doc.getTextWidth(T(s.titulo)) + 14;
  doc.setDrawColor(cor[0], cor[1], cor[2]).setLineWidth(0.6).rect(105 - tw / 2, y, tw, g(9));
  doc.setTextColor(cor[0], cor[1], cor[2]).text(T(s.titulo), 105, y + g(6.3), { align: 'center' });
  doc.setTextColor(0, 0, 0); y += g(15);

  chk(40);
  const bloco = function (x, w, tit, pares) {
    doc.setFont('Helvetica', 'bold').setFontSize(fs(11)).setTextColor(0, 0, 0).text(tit, x, y);
    doc.setLineWidth(0.2).setDrawColor(0, 0, 0).line(x, y + 2, x + w, y + 2);
    let yy = y + g(7);
    doc.setFont('Helvetica', 'normal').setFontSize(fs(9.5));
    pares.forEach(function (p) {
      doc.splitTextToSize(p[0] + ': ' + (peLimpa(p[1]) || '---'), w).forEach(function (l) { doc.text(l, x, yy); yy += LH; });
      yy += 0.8 * k;
    });
    return yy;
  };
  const y1 = bloco(15, 85, R.secao, [[R.modelo, s.vei.modelo], [R.placa, s.vei.placa], [R.ano, s.vei.ano], [R.cor, s.vei.cor], ['AVALIADOR', s.vei.avaliador]]);
  const y2 = bloco(110, 85, 'CLIENTE', [['NOME', s.cli.nome], ['ENDEREÇO', s.cli.end], ['TEL', s.cli.tel], ['CIDADE', s.cli.cidade]]);
  y = Math.max(y1, y2) + g(3);

  const sl = doc.splitTextToSize(T(peLimpa(s.servico) || '---').toUpperCase(), 180);
  chk(10 + sl.length * 5);
  doc.setFont('Helvetica', 'bold').setFontSize(fs(10)).text('SERVIÇO A SER REALIZADO:', 15, y); y += g(5);
  doc.setFont('Helvetica', 'normal').setFontSize(fs(9.5));
  sl.forEach(function (l) { doc.text(l, 15, y); y += LH; });
  y += g(3);

  const itens = (s.itens || []).filter(function (i) { return peLimpa(i.desc) || peLimpa(i.valor); });
  if (itens.length) {
    chk(20);
    doc.setFillColor(cor[0], cor[1], cor[2]).rect(15, y, 180, g(7), 'F');
    doc.setFont('Helvetica', 'bold').setFontSize(fs(9)).setTextColor(255, 255, 255);
    doc.text('DESCRIÇÃO', 17, y + g(4.8)); doc.text('VALOR (R$)', 193, y + g(4.8), { align: 'right' });
    y += g(7); doc.setTextColor(0, 0, 0).setFont('Helvetica', 'normal').setFontSize(fs(9.5));
    itens.forEach(function (i) {
      const ls = doc.splitTextToSize(T(i.desc), 140), h = ls.length * LH + 3 * k;
      chk(h);
      ls.forEach(function (l, n) { doc.text(l, 17, y + g(4.6) + n * LH); });
      const v = parseFloat(String(i.valor).replace(',', '.'));
      if (!isNaN(v)) doc.text(v.toFixed(2).replace('.', ','), 193, y + g(4.6), { align: 'right' });
      y += h; doc.setDrawColor(200, 200, 200).setLineWidth(0.2).line(15, y, 195, y);
    });
    y += g(3);
  }

  y += g(3);
  if (qrUrl) {
    // QR e total na mesma faixa, para ocupar menos altura
    const q = 34 * Math.max(k, 0.82), H = q + 8;
    chk(H + 4);
    doc.setDrawColor(cor[0], cor[1], cor[2]).setLineWidth(0.5).rect(15, y, 180, H);
    doc.addImage(qrUrl, 'PNG', 19, y + 4, q, q);
    const tx = 19 + q + 6, larg = 190 - 60 - tx;
    doc.setFont('Helvetica', 'bold').setFontSize(fs(12)).setTextColor(0, 0, 0).text('PAGUE VIA PIX', tx, y + 10);
    doc.setFont('Helvetica', 'normal').setFontSize(fs(8.5)).setTextColor(80, 80, 80);
    doc.splitTextToSize('Escaneie o QR Code com o aplicativo do seu banco', larg).forEach(function (l, n) { doc.text(l, tx, y + 15.5 + n * 4); });
    doc.setFontSize(7).setTextColor(110, 110, 110);
    doc.splitTextToSize('Chave: ' + T(s.pix.chave), larg).slice(0, 2).forEach(function (l, n) { doc.text(l, tx, y + H - 8 + n * 3); });
    doc.setFont('Helvetica', 'normal').setFontSize(fs(9)).setTextColor(90, 90, 90).text('TOTAL', 191, y + H / 2 - 4, { align: 'right' });
    doc.setFont('Helvetica', 'bold').setFontSize(fs(17)).setTextColor(0, 0, 0).text(appBRL(total), 191, y + H / 2 + 5, { align: 'right' });
    doc.setTextColor(0, 0, 0);
    y += H + g(5);
  } else {
    chk(24);
    doc.setDrawColor(cor[0], cor[1], cor[2]).setLineWidth(0.5).rect(65, y, 80, g(16));
    doc.setFont('Helvetica', 'normal').setFontSize(fs(9)).setTextColor(90, 90, 90).text('TOTAL R$', 105, y + g(5), { align: 'center' });
    doc.setFont('Helvetica', 'bold').setFontSize(fs(15)).setTextColor(0, 0, 0).text(appBRL(total), 105, y + g(12), { align: 'center' });
    y += g(24);
  }

  const ol = doc.splitTextToSize(T(s.obs), 172), oh = Math.max(g(16), g(10) + ol.length * 4.5 * k);
  chk(oh + 4);
  doc.setDrawColor(0, 0, 0).setLineWidth(0.2).rect(15, y, 180, oh);
  doc.setFont('Helvetica', 'bold').setFontSize(fs(9)).setTextColor(0, 0, 0).text('OBSERVAÇÕES', 18, y + 5);
  doc.setFont('Helvetica', 'normal').setFontSize(fs(9));
  ol.forEach(function (l, n) { doc.text(l, 18, y + g(10.5) + n * 4.5 * k); });
  y += oh + g(4);

  if (s.assinatura) {
    y += g(14); chk(12);
    doc.setLineWidth(0.2).setDrawColor(0, 0, 0).line(60, y, 150, y); y += 4.5;
    doc.setFont('Helvetica', 'bold').setFontSize(fs(9)).text('ASSINATURA DO CLIENTE', 105, y, { align: 'center' });
  }
  return doc;
}

function pdfEdBaixar() {
  pdfEdTudo(true);
  const s = window.__pdfEd; if (!s) return;
  if (typeof mostrarToast === 'function') mostrarToast('Gerando PDF...', 'aviso');
  const payloadPix = pdfEdPixPayload(s);
  Promise.all([ensureJsPDF(), payloadPix ? pdfEdQr(payloadPix).catch(function () { return null; }) : Promise.resolve(null)]).then(function (res) {
    const qrUrl = res[1];
    if (payloadPix && !qrUrl && typeof mostrarToast === 'function') mostrarToast('Não foi possível gerar o QR Code (' + (window.__peQrMotivo || 'erro') + '). O PDF sai sem ele.', 'aviso');
    // tenta caber tudo em uma folha: reduz espaços e fontes aos poucos
    const escalas = [1, 0.92, 0.84, 0.76, 0.68];
    let doc = null, melhor = null;
    for (let i = 0; i < escalas.length; i++) {
      doc = pdfEdDesenhar(s, qrUrl, escalas[i]);
      const pg = doc.getNumberOfPages();
      if (!melhor || pg < melhor.pg) melhor = { doc: doc, pg: pg };
      if (pg === 1) break;
    }
    doc = melhor.doc;
    const base = String(s.titulo || 'documento').toLowerCase().replace(/[^a-z0-9]+/gi, '_');
    pdfEdBaixarSeguro(doc, base + '_' + (String(s.cli.nome || '').replace(/\s+/g, '_') || 'cliente') + '.pdf');
  }).catch(function (err) {
    console.error('Erro ao gerar PDF:', err);
    if (typeof mostrarToast === 'function') mostrarToast('Não foi possível gerar o PDF: ' + ((err && err.message) || 'erro inesperado'), 'erro');
  });
}

function pdfEdBaixarSeguro(doc, nomeArq) {
 try {
 doc.save(nomeArq);
 if (typeof mostrarToast === 'function') mostrarToast('PDF gerado! Verifique a pasta de downloads.', 'sucesso');
 } catch (e) {
 console.warn('Download direto falhou, abrindo em nova aba:', e);
 try {
 const url = doc.output('bloburl');
 const a = document.createElement('a');
 a.href = url; a.download = nomeArq; a.rel = 'noopener'; a.target = '_blank';
 document.body.appendChild(a); a.click(); a.remove();
 if (typeof mostrarToast === 'function') mostrarToast('PDF aberto em nova aba. Use o botão de baixar de lá.', 'aviso');
 } catch (e2) {
 if (typeof mostrarToast === 'function') mostrarToast('Não foi possível baixar o PDF neste navegador.', 'erro');
 }
 }
}

/* ===== PIX do Editor de PDF ===== */
function pdfEdChavePix(c) {
  c = String(c || '').trim();
  if (!c) return '';
  if (c.indexOf('@') >= 0) return c.toLowerCase();
  if (/[a-z]/i.test(c)) return c.toLowerCase();
  var d = c.replace(/[^0-9]/g, '');
  if (c.indexOf('(') >= 0 || c.charAt(0) === '+') return (d.indexOf('55') === 0 && d.length >= 12) ? '+' + d : '+55' + d;
  return d;
}

function pdfEdPixPayload(s) {
  if (!s || !s.pix || !s.pix.ativo) return '';
  var chave = pdfEdChavePix(s.pix.chave);
  var total = pdfEdTotal(s);
  if (!chave || !(total > 0)) return '';
  return pixMontarPayload(chave, (s.emp && s.emp.nome) || 'ALDINEICAR', s.pix.cidade || 'SATIRO DIAS', total);
}

function pdfEdQrSync(payload) {
  if (!payload) return null;
  window.__peQr = window.__peQr || {};
  if (window.__peQr[payload]) return window.__peQr[payload];
  try {
    var u = QRNY.dataURL(payload, { ecl: 'M', quiet: 4 });
    window.__peQr[payload] = u; window.__peQrMotivo = ''; return u;
  } catch (e) { window.__peQrMotivo = (e && e.message) || 'erro'; console.error('QR Code:', e); return null; }
}

function pdfEdQr(payload) { return Promise.resolve(pdfEdQrSync(payload)); }

function pdfEdCopiarPix() {
  pdfEdTudo(true);
  const p = pdfEdPixPayload(window.__pdfEd);
  if (!p) { if (typeof mostrarToast === 'function') mostrarToast('Ative o PIX, informe a chave e um total maior que zero.', 'aviso'); return; }
  const ok = function () { if (typeof mostrarToast === 'function') mostrarToast('Código PIX copiado!', 'sucesso'); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(p).then(ok).catch(function () { prompt('Copie o código PIX:', p); });
  else prompt('Copie o código PIX:', p);
}

/* ===== Editor de PDF: layout rolável e modo escuro ===== */
function peEstilosV2() {
  if (!document.head || document.getElementById('pe-estilos-v2')) return;
  var st = document.createElement('style');
  st.id = 'pe-estilos-v2';
  st.textContent = [
    '.pe-form-col{max-height:calc(100vh - 190px);max-height:calc(100dvh - 190px);overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:0 4px 8px 0}',
    '.pe-sec summary{display:flex;justify-content:space-between;align-items:center;gap:8px}',
    '.pe-sec summary::after{content:"▾";opacity:.6;transition:transform .2s;flex:0 0 auto}',
    '.pe-sec[open]{border-color:#dc2626}',
    '.pe-sec[open] summary::after{transform:rotate(180deg)}',
    '.pe-acoes{position:sticky;bottom:0;display:grid;gap:8px;padding:10px 0 4px;background:var(--bg);z-index:2}',
    '@media (max-width:900px){.pe-form-col{max-height:calc(100vh - 250px);max-height:calc(100dvh - 250px)}}',
    'html[data-theme="dark"] .pe-sec,html[data-theme="dark"] .cli-card,html[data-theme="dark"] .sv-card,html[data-theme="dark"] .gst-secao,html[data-theme="dark"] .gst-resumo div,html[data-theme="dark"] .gst-fixa{background:var(--surface);color:var(--ink);border-color:var(--line)}',
    'html[data-theme="dark"] .pe-in,html[data-theme="dark"] .gst-in,html[data-theme="dark"] .sv-busca,html[data-theme="dark"] .gst-mes input,html[data-theme="dark"] .gst-fixa-valor input,html[data-theme="dark"] .sv-body .select-status-inline{background:var(--bg-2);color:var(--ink);border-color:var(--line);color-scheme:dark}',
    'html[data-theme="dark"] select option{background:#1c2536;color:#ffffff}',
    'html[data-theme="dark"] .sv-btn,html[data-theme="dark"] .pe-btn,html[data-theme="dark"] .gst-mes-btn,html[data-theme="dark"] .sv-chip,html[data-theme="dark"] .pe-tabs button{background:var(--bg-2);color:var(--ink);border-color:var(--line)}',
    'html[data-theme="dark"] .sv-chip.ativo,html[data-theme="dark"] .pe-tabs button.ativo,html[data-theme="dark"] .pe-btn-red{background:#dc2626;border-color:#dc2626;color:#fff}',
    'html[data-theme="dark"] .sv-azul{background:#2563eb;border-color:#2563eb;color:#fff}',
    'html[data-theme="dark"] .sv-verde{background:#16a34a;border-color:#16a34a;color:#fff}',
    'html[data-theme="dark"] .sv-vermelho{background:transparent;color:#f87171;border-color:rgba(248,113,113,.45)}',
    'html[data-theme="dark"] .gst-neg{color:#f87171}',
    'html[data-theme="dark"] .sv-fin div{background:var(--bg-2)}',
    'html[data-theme="dark"] .sv-sub,html[data-theme="dark"] .pe-lab,html[data-theme="dark"] .gst-lab,html[data-theme="dark"] .gst-dica,html[data-theme="dark"] #cal-legenda{color:var(--muted)}',
    'html[data-theme="dark"] #pe-prev-wrap{background:#0b1220}',
    'html[data-theme="dark"] #gst-form-card.aberto{background:var(--surface);color:var(--ink)}',
    'html[data-theme="dark"] .cal-carga-1{background:rgba(250,204,21,.30) !important}',
    'html[data-theme="dark"] .cal-carga-2{background:rgba(249,115,22,.34) !important}',
    'html[data-theme="dark"] .cal-carga-3{background:rgba(239,68,68,.38) !important}'
  ].join('');
  document.head.appendChild(st);
}

/* exportações globais */
window.pdfEdIrSecao = pdfEdIrSecao;
window.pdfEdBaixarSeguro = pdfEdBaixarSeguro;
window.pdfEdAbrir = pdfEdAbrir;
window.pdfEdBaixar = pdfEdBaixar;
window.pdfEdTudo = pdfEdTudo;
window.pdfEdCarregarFonte = pdfEdCarregarFonte;
window.pdfEdAddItem = pdfEdAddItem;
window.pdfEdRemItem = pdfEdRemItem;
window.pdfEdAba = pdfEdAba;
window.pdfEdSalvarPadrao = pdfEdSalvarPadrao;
window.pdfEdQrSync = pdfEdQrSync;
window.pdfEdCopiarPix = pdfEdCopiarPix;
