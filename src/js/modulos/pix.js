/* ======================================================================
   PIX (BR Code)
   (somente declarações de função: carregadas antes de tudo, como o
   hoisting do script original)
   ====================================================================== */

function desenharQrSignup(payload) {
 const box = document.getElementById('signupPixQr');
 if (!box) return;
 box.innerHTML = '<p style="color:#a1a1aa;font-size:12px;padding:12px;">Carregando QR...</p>';
 ensureQRCode().then(function() {
 box.innerHTML = '';
 try {
 const canvas = document.createElement('canvas');
 box.appendChild(canvas);
 QRCode.toCanvas(canvas, payload, { width: 180, margin: 2, color: { dark: '#000000', light: '#ffffff' } }, function(err) {
 if (err) {
 box.innerHTML = '<p style="color:#a1a1aa;font-size:12px;">Use o código copia e cola abaixo.</p>';
 }
 });
 } catch (e) {
 box.innerHTML = '<p style="color:#a1a1aa;font-size:12px;padding:12px;">QR indisponível — use o copia e cola.</p>';
 }
 }).catch(function() {
 box.innerHTML = '<p style="color:#a1a1aa;font-size:12px;padding:12px;">QR indisponível — use o copia e cola.</p>';
 });
 }

function gerarPayloadPixSimples({ chave, nome, cidade, valor, txid }) {
 const chaveLimpa = String(chave || '').replace(/\s/g, '');
 const nomeLimpo = (nome || 'ALDINEICAR').substring(0, 25).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
 const cidadeLimpa = (cidade || 'SATIRO DIAS').substring(0, 15).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
 const mai = pixTLV('00', 'BR.GOV.BCB.PIX') + pixTLV('01', chaveLimpa);
 let payload = pixTLV('00','01') + pixTLV('26', mai) + pixTLV('52','0000') + pixTLV('53','986')
 + pixTLV('54', Number(valor).toFixed(2)) + pixTLV('58','BR') + pixTLV('59', nomeLimpo)
 + pixTLV('60', cidadeLimpa) + pixTLV('62', pixTLV('05', (txid||'***').substring(0,25))) + '6304';
 payload += pixCRC16(payload);
 return payload;
}

function copiarPixCopiaCola() {
 const ta = document.getElementById('pixCopiaCola');
 if (!ta || !ta.value) return;
 navigator.clipboard.writeText(ta.value).then(function() {
 alert('Código PIX copiado!');
 }).catch(function() {
 ta.select();
 document.execCommand('copy');
 alert('Código PIX copiado!');
 });
}

async function obterPixDaOficina(idDono) {
 try {
 const { data } = await supabaseClient.from('user_data').select('dados_oficina').eq('user_id', idDono).single();
 if (data && data.dados_oficina && data.dados_oficina.pix) {
 const pix = String(data.dados_oficina.pix).trim();
 if (pix) {
 return {
 chave: pix.replace(/\s/g, ''),
 nome: data.dados_oficina.nome || 'ALDINEICAR'
 };
 }
 }
 } catch (e) {}
 if (typeof dadosOficina !== 'undefined' && dadosOficina && dadosOficina.pix) {
 return {
 chave: String(dadosOficina.pix).replace(/\s/g, ''),
 nome: dadosOficina.nome || 'ALDINEICAR'
 };
 }
 return null;
}

function desenharQrSimples(payload) {
 const box = document.getElementById('pixQrBox');
 if (!box) return;
 box.innerHTML = '<p style="color:#a1a1aa;font-size:12px;text-align:center;padding:12px;">Carregando QR...</p>';

 function fallbackImg() {
 const img = document.createElement('img');
 img.width = 200; img.height = 200;
 img.style.borderRadius = '8px'; img.style.background = '#fff'; img.style.padding = '8px';
 img.src = 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=' + encodeURIComponent(payload);
 box.innerHTML = '';
 box.appendChild(img);
 }

 ensureQRCode().then(function() {
 box.innerHTML = '';
 const canvas = document.createElement('canvas');
 canvas.style.background = '#fff';
 canvas.style.borderRadius = '8px';
 canvas.style.padding = '8px';
 box.appendChild(canvas);
 QRCode.toCanvas(canvas, payload, { width: 200, margin: 2 }, function(err) {
 if (err) fallbackImg();
 });
 }).catch(function() {
 fallbackImg();
 });
}

/**
 * Fluxo principal: registra venda + cria preferência MP + inicia poll
 * Substitui o PIX estático como caminho preferencial.
 */
async function gerarPixSimplesERegistrar() {
  // IDs do modal dinâmico da vitrine: vendaNome / vendaTel / vendaQtd
  // IDs legados: vendaNomeCliente, compraNomeCliente, etc.
  var inputNome = document.getElementById('vendaNome')
    || document.getElementById('vendaNomeCliente')
    || document.getElementById('compraNomeCliente');
  var inputTel = document.getElementById('vendaTel')
    || document.getElementById('vendaTelCliente')
    || document.getElementById('compraTelCliente');
  var inputQtd = document.getElementById('vendaQtd')
    || document.getElementById('compraQtd');
  if (!inputNome || !inputTel) {
    console.warn('[loja] campos nome/tel não encontrados no DOM');
    alert('Erro no formulário de compra. Feche e abra de novo.');
    return;
  }
  var nomeCliente = (inputNome.value || '').trim();
  var telCliente = (inputTel.value || '').trim();
  var qtd = parseInt(inputQtd && inputQtd.value, 10) || 1;
  if (!nomeCliente || !telCliente) {
    alert('Informe nome e WhatsApp.');
    if (!nomeCliente && inputNome.focus) inputNome.focus();
    else if (inputTel.focus) inputTel.focus();
    return;
  }

  var idDono = null;
  if (typeof obterIdLojaAtual === 'function') idDono = obterIdLojaAtual();
  if (!idDono && typeof idOficinaDaLojaAtual !== 'undefined') idDono = idOficinaDaLojaAtual;
  if (!idDono && typeof usuarioAtualId !== 'undefined') idDono = usuarioAtualId;
  if (!idDono) {
    alert('Oficina não identificada. Abra a vitrine pelo link correto.');
    return;
  }
  if (typeof precoUnitarioSelecionado === 'undefined' || !produtoSelecionadoParaCompra) {
    alert('Produto não selecionado.');
    return;
  }
  if (qtd < 1) qtd = 1;
  if (typeof estoqueDisponivelSelecionado === 'number' && qtd > estoqueDisponivelSelecionado) {
    qtd = estoqueDisponivelSelecionado;
  }
  var total = qtd * precoUnitarioSelecionado;
  if (!(total > 0)) {
    alert('Valor inválido.');
    return;
  }

  var idVenda = 'VD' + Date.now();
  var externalRef = ('LOJA-' + idVenda).substring(0, 64);
  var btnGerar = document.querySelector('#etapaDadosCompra button, button[onclick*="gerarPixSimplesERegistrar"]');

  try {
    if (btnGerar) { btnGerar.disabled = true; btnGerar.textContent = 'Gerando pagamento...'; }

    // 1) registra venda aguardando
    var { data: dadosAtuais, error: erroBusca } = await supabaseClient
      .from('user_data')
      .select('historico')
      .eq('user_id', idDono)
      .single();
    if (erroBusca) throw new Error('Erro ao conectar na oficina.');

    var hist = Array.isArray(dadosAtuais.historico) ? dadosAtuais.historico : [];
    hist.unshift({
      id_venda: idVenda,
      data: new Date().toLocaleDateString('pt-BR'),
      status: 'Aguardando PIX',
      tipo_registro: 'VENDA_DIRETA_BALCAO',
      pagamento: 'PIX Mercado Pago',
      pix_txid: externalRef,
      mp_external_ref: externalRef,
      cliente: { nome: nomeCliente, tel: telCliente, endereco: 'Vitrine Virtual' },
      veiculo: { modelo: 'Balcão / Vitrine', placa: '---' },
      produto_nome: typeof nomeProdutoSelecionado !== 'undefined' ? nomeProdutoSelecionado : 'Produto',
      produto_id: produtoSelecionadoParaCompra,
      quantidade: qtd,
      valor_unitario: precoUnitarioSelecionado,
      total_pago: total,
      lucro: total
    });

    var { error: erroUp } = await supabaseClient
      .from('user_data')
      .update({ historico: hist, updated_at: new Date().toISOString() })
      .eq('user_id', idDono);
    if (erroUp) throw erroUp;

    // 2) tenta preferência MP da OFICINA (dinheiro na conta dela)
    var pref = await criarPreferenciaLojaMP({
      valor: total,
      titulo: (typeof nomeProdutoSelecionado !== 'undefined' ? nomeProdutoSelecionado : 'Produto') + ' x' + qtd,
      office_id: idDono,
      id_venda: idVenda,
      external_reference: externalRef,
      nome: nomeCliente,
      email: (telCliente.replace(/\D/g, '') || 'cliente') + '@cliente.aldineicar.app',
      success_url: window.location.origin + window.location.pathname
        + (window.location.search || '?') + (window.location.search ? '&' : '')
        + 'loja_pago=1&ref=' + encodeURIComponent(externalRef)
        + '&office=' + encodeURIComponent(idDono)
        + '&venda=' + encodeURIComponent(idVenda)
    });

    // Sem MP da oficina → PIX manual (chave da oficina)
    if (pref && (pref.modo === 'manual' || pref.error === 'oficina_sem_mp')) {
      await gerarPixManualOficinaFallback({
        idDono: idDono,
        idVenda: idVenda,
        externalRef: externalRef,
        total: total,
        nomeCliente: nomeCliente,
        telCliente: telCliente,
        qtd: qtd
      });
      return;
    }

    var initPoint = pref.init_point || pref.sandbox_init_point;
    if (!initPoint) throw new Error(pref.error || pref.message || 'Link de pagamento não retornado');
    console.log('[loja] cobrança collector=', pref.collector || 'oficina', 'mp_user_id=', pref.mp_user_id || '(oauth)');

    salvarLojaVendaPendente({
      office_id: idDono,
      id_venda: idVenda,
      external_reference: externalRef,
      preference_id: pref.preference_id || pref.id,
      valor: total,
      init_point: initPoint
    });

    // 3) UI etapa pagamento
    var etapaDados = document.getElementById('etapaDadosCompra');
    var etapaPix = document.getElementById('etapaPixCompra');
    if (etapaDados) etapaDados.style.display = 'none';
    if (etapaPix) {
      etapaPix.style.display = 'block';
      // injeta status + botões MP se não existirem
      if (!document.getElementById('lojaPixStatusTxt')) {
        var box = document.createElement('div');
        box.id = 'lojaPixAutoBox';
        box.style.cssText = 'margin:12px 0;padding:14px;background:#111;border:1px solid #333;border-radius:12px;text-align:center;';
        box.innerHTML =
          '<p id="lojaPixStatusTxt" style="margin:0 0 12px;color:#e4e4e7;font-size:13px;font-weight:600;line-height:1.4;">Redirecionando ao Mercado Pago...</p>'
          + '<a id="btnLojaAbrirMp" href="' + initPoint + '" target="_blank" rel="noopener" '
          + 'style="display:inline-block;width:100%;box-sizing:border-box;padding:14px;background:#22c55e;color:#fff;border:none;border-radius:10px;font-weight:800;text-decoration:none;margin-bottom:8px;">💳 Pagar com PIX (Mercado Pago)</a>'
          + '<button type="button" id="btnLojaJaPaguei" style="display:none;width:100%;padding:12px;background:#2563eb;color:#fff;border:none;border-radius:10px;font-weight:700;cursor:pointer;">✓ Já paguei — verificar</button>';
        etapaPix.insertBefore(box, etapaPix.firstChild);
        document.getElementById('btnLojaJaPaguei').onclick = function() {
          verificarLojaJaPaguei();
        };
      } else {
        var a = document.getElementById('btnLojaAbrirMp');
        if (a) a.href = initPoint;
      }
    }

    var vg = document.getElementById('pixValorGrande');
    if (vg) vg.innerText = 'R$ ' + total.toFixed(2);
    var pid = document.getElementById('pixPedidoId');
    if (pid) pid.innerText = 'Pedido: ' + idVenda;

    // esconde PIX estático antigo se preferir só MP
    var qr = document.getElementById('pixQrBox');
    var copia = document.getElementById('pixCopiaCola');
    if (qr) qr.innerHTML = '<p style="color:#94a3b8;font-size:12px;">Use o botão verde para pagar com PIX no Mercado Pago.<br>A confirmação é automática.</p>';
    if (copia) copia.style.display = 'none';

    iniciarPollLojaPix();

    // abre MP em nova aba
    try { window.open(initPoint, '_blank'); } catch (e2) {}

  } catch (err) {
    console.error(err);
    alert('Erro ao gerar pagamento: ' + (err.message || err));
  } finally {
    if (btnGerar) { btnGerar.disabled = false; btnGerar.textContent = 'Gerar PIX →'; }
  }
}

// processarPagamentoPix do modal HTML antigo → mesmo fluxo
async function processarPagamentoPix() {
  // mapeia campos do modalCompraProduto para o fluxo dinâmico se necessário
  if (typeof produtoSelecionadoParaCompra === 'undefined' || !produtoSelecionadoParaCompra) {
    // tenta do modal fixo
    alert('Selecione o produto novamente.');
    return;
  }
  return gerarPixSimplesERegistrar();
}

function pixCRC16(payload) {
 let crc = 0xFFFF;
 for (let i = 0; i < payload.length; i++) {
 crc ^= payload.charCodeAt(i) << 8;
 for (let j = 0; j < 8; j++) {
 crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) : (crc << 1);
 crc &= 0xFFFF;
 }
 }
 return crc.toString(16).toUpperCase().padStart(4, '0');
}

function pixTLV(id, value) {
 const v = String(value);
 return id + String(v.length).padStart(2, '0') + v;
}

function gerarPayloadPix({ chave, nome, cidade, valor, txid }) {
 const chaveLimpa = String(chave).replace(/\s/g, '');
 const nomeLimpo = (nome || 'ALDINEICAR').substring(0, 25).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
 const cidadeLimpa = (cidade || 'SATIRO DIAS').substring(0, 15).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
 const mai = pixTLV('00', 'BR.GOV.BCB.PIX') + pixTLV('01', chaveLimpa);
 let payload = pixTLV('00','01') + pixTLV('26', mai) + pixTLV('52','0000') + pixTLV('53','986')
 + pixTLV('54', Number(valor).toFixed(2)) + pixTLV('58','BR') + pixTLV('59', nomeLimpo)
 + pixTLV('60', cidadeLimpa) + pixTLV('62', pixTLV('05', (txid||'***').substring(0,25))) + '6304';
 payload += pixCRC16(payload);
 return payload;
}

/* ===== PIX (BR Code estático) ===== */
function pixCrc16(str) {
  var crc = 0xFFFF;
  for (var i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (var j = 0; j < 8; j++) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) : (crc << 1);
    crc &= 0xFFFF;
  }
  return ('0000' + crc.toString(16).toUpperCase()).slice(-4);
}

function pixCampo(id, v) { v = String(v); return id + ('0' + v.length).slice(-2) + v; }

function pixTexto(s, max, padrao) {
  var t = String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim().toUpperCase().substring(0, max).trim();
  return t || padrao;
}

function pixMontarPayload(chave, nome, cidade, valor) {
  var mai = pixCampo('00', 'BR.GOV.BCB.PIX') + pixCampo('01', chave);
  var p = pixCampo('00', '01') + pixCampo('01', '11') + pixCampo('26', mai) + pixCampo('52', '0000') + pixCampo('53', '986');
  if (valor > 0) p += pixCampo('54', Number(valor).toFixed(2));
  p += pixCampo('58', 'BR') + pixCampo('59', pixTexto(nome, 25, 'RECEBEDOR')) + pixCampo('60', pixTexto(cidade, 15, 'BRASIL'));
  p += pixCampo('62', pixCampo('05', '***')) + '6304';
  return p + pixCrc16(p);
}

/* exportações globais */
window.gerarPixSimplesERegistrar = gerarPixSimplesERegistrar;
window.processarPagamentoPix = processarPagamentoPix;
