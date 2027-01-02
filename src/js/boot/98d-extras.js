/* Marca em uma linha, aviso sem internet, bloqueio de agenda, descanso de tela e tour */
function iniciarExtras() {
  var $ = function (id) { return document.getElementById(id); };
  var el = function (cls, html, pai) { var d = document.createElement('div'); d.className = cls; d.innerHTML = html || ''; (pai || document.body).appendChild(d); return d; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var oficina = function () { return (typeof dadosOficina !== 'undefined' && dadosOficina) || {}; };
  var nomeOficina = function () { return oficina().nome || 'Aldinei Car'; };
  var logado = function () { var a = $('appContainer'), l = $('loginOverlay'); return a && a.style.display !== 'none' && (!l || getComputedStyle(l).display === 'none'); };
  var br = function (iso) { return iso.split('-').reverse().join('/'); };

  /* marca e internet */
  var conteudo = document.querySelector('.content'), marca = document.createElement('div');
  marca.className = 'marca';
  if (conteudo) conteudo.insertBefore(marca, conteudo.firstChild);
  function desenharMarca() {
    var img = document.querySelector('#headerLogoContainer img');
    var logo = img ? '<img src="' + esc(img.src) + '" alt="">' : '<i>' + esc(nomeOficina().charAt(0)) + '</i>';
    marca.innerHTML = logo + '<b>' + esc(nomeOficina()) + '</b>';
    var s = document.querySelector('#appSidebar .side-brand');
    if (s) { s.querySelector('.side-brand-mark').innerHTML = logo; var st = s.querySelector('strong'); if (st) st.textContent = nomeOficina(); }
  }
  var hl = $('headerLogoContainer');
  if (hl) new MutationObserver(desenharMarca).observe(hl, { childList: true, subtree: true });
  var semNet = el('sem-net', 'Sem internet');
  function rede() { semNet.hidden = navigator.onLine; }
  addEventListener('online', rede); addEventListener('offline', rede); rede();

  /* ===== bloqueio de agenda ===== */
  var MOTIVOS = ['Folga', 'Feriado', 'Viagem', 'Cabine ocupada', 'Outro'];
  var SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  var F, caixa = el('bq-fundo'); caixa.hidden = true;
  function datasDe(f) {
    if (f.tipo === 'semana' && f.dias) {
      var lista = [], c = new Date(f.de + 'T12:00:00');
      for (var i = 0; i < 364; i++) { if (f.dias.indexOf(c.getDay()) >= 0) lista.push(dataISO(c)); c.setDate(c.getDate() + 1); }
      return lista;
    }
    var out = [], d = new Date(f.de + 'T12:00:00'), fim = new Date((f.tipo === 'periodo' ? f.ate : f.de) + 'T12:00:00');
    if (f.tipo === 'semana') fim.setDate(fim.getDate() + 7 * 51);
    for (var n = 0; d <= fim && n < 400; n++) { out.push(dataISO(d)); d.setDate(d.getDate() + (f.tipo === 'semana' ? 7 : 1)); }
    return out;
  }
  var naParte = function (hora, parte) { return parte === 'todo' || (parte === 'manha') === (String(hora) < '12:00'); };
  function afetados() {
    var ds = datasDe(F);
    return coletarAgendamentos().map(function (x) { return x.item; }).filter(function (it) {
      var a = it.agendamento || {}; return agdAtivo(it) && ds.indexOf(a.data) >= 0 && naParte(a.hora || '', F.parte);
    });
  }
  function chips(campo, ops) {
    return '<div class="bq-chips">' + ops.map(function (o) { return '<button type="button" data-c="' + campo + '" data-v="' + o[0] + '" class="' + (F[campo] === o[0] ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</div>';
  }
  function desenharBloqueio() {
    var d = obterDisponibilidadeOficina(), valido = F.de && (F.tipo !== 'periodo' || F.ate >= F.de) && (F.tipo !== 'semana' || F.dias.length), af = valido ? afetados() : [];
    var regras = d.bloqueios || [], daRegra = [];
    regras.forEach(function (r) { daRegra = daRegra.concat(r.datas || []); });
    var lista = regras.map(function (r, i) {
      var q = r.tipo === 'periodo' ? br(r.de) + ' a ' + br(r.ate) : r.tipo === 'semana' ? 'Toda semana: ' + (r.dias || [new Date(r.de + 'T12:00').getDay()]).map(function (n) { return SEMANA[n]; }).join(', ') : br(r.de);
      return '<li>' + esc(q + ' · ' + { todo: 'dia todo', manha: 'manhã', tarde: 'tarde' }[r.parte] + ' · ' + r.motivo) + '<button type="button" data-rm="' + i + '">Remover</button></li>';
    }).concat((d.bloqueados || []).filter(function (x) { return daRegra.indexOf(x) < 0; }).map(function (x) { return '<li>' + br(x) + ' · dia todo<button type="button" data-rmd="' + x + '">Remover</button></li>'; })).join('');
    caixa.innerHTML = '<div class="bq" role="dialog" aria-modal="true" aria-label="Bloquear agenda"><h3>Bloquear agenda<button type="button" data-fechar aria-label="Fechar">✕</button></h3>' +
      chips('tipo', [['dia', 'Um dia'], ['periodo', 'Período'], ['semana', 'Toda semana']]) +
      (F.tipo === 'semana' ? '<p>Dias da semana (toque em um ou mais)</p><div class="bq-sem">' + SEMANA.map(function (n, i) { var on = F.dias.indexOf(i) >= 0; return '<button type="button" data-dia="' + i + '" aria-pressed="' + on + '" class="' + (on ? 'on' : '') + '">' + n + '</button>'; }).join('') + '</div>' : '') +
      '<div class="bq-datas"><label>' + (F.tipo === 'periodo' ? 'De' : F.tipo === 'semana' ? 'A partir de' : 'Dia') + '<input type="date" data-d="de" value="' + F.de + '"></label>' +
      (F.tipo === 'periodo' ? '<label>Até<input type="date" data-d="ate" value="' + F.ate + '"></label>' : '') + '</div>' +
      '<p>Quanto do dia</p>' + chips('parte', [['todo', 'Dia todo'], ['manha', 'Manhã'], ['tarde', 'Tarde']]) +
      '<p>Motivo</p>' + chips('motivo', MOTIVOS.map(function (m) { return [m, m]; })) +
      (af.length ? '<div class="bq-aviso">⚠ ' + af.length + ' serviço(s) já marcado(s):' + af.map(function (it) {
        var c = it.cliente || {}, t = String(c.tel || '').replace(/\D/g, ''); if (t.length === 10 || t.length === 11) t = '55' + t;
        var msg = 'Olá ' + (c.nome || '') + '! Precisamos remarcar seu serviço do dia ' + br(it.agendamento.data) + '. Qual outro dia fica bom? — ' + nomeOficina();
        return '<div>' + esc(br(it.agendamento.data) + ' · ' + (c.nome || 'Cliente')) + (t ? ' <a target="_blank" rel="noopener" href="https://wa.me/' + t + '?text=' + encodeURIComponent(msg) + '">Avisar</a>' : '') + '</div>';
      }).join('') + '</div>' : '') +
      '<button type="button" class="bq-ok" data-ok' + (valido ? '' : ' disabled') + '>Bloquear</button>' +
      (lista ? '<p>Bloqueios ativos</p><ul>' + lista + '</ul>' : '') +
      '<button type="button" class="bq-link" data-horarios>Dias e horários de atendimento</button></div>';
  }
  async function gravar(d) {
    dadosOficina.disponibilidade = d;
    try { await salvarNoBanco(); mostrarToast('Agenda atualizada', 'sucesso'); } catch (e) { mostrarToast('Não foi possível salvar. Tente de novo.', 'erro'); }
    desenharBloqueio();
  }
  var painelAntigo = window.togglePainelBloqueio;
  window.togglePainelBloqueio = function () { F = { tipo: 'dia', de: _hojeISO(), ate: _hojeISO(), parte: 'todo', motivo: 'Folga', dias: [] }; caixa.hidden = false; desenharBloqueio(); };
  caixa.addEventListener('change', function (e) { if (e.target.dataset.d) { F[e.target.dataset.d] = e.target.value; desenharBloqueio(); } });
  caixa.addEventListener('click', function (e) {
    if (e.target === caixa) { caixa.hidden = true; return; }
    var b = e.target.closest('button'); if (!b) return;
    var x = b.dataset, d = obterDisponibilidadeOficina();
    if ('fechar' in x) caixa.hidden = true;
    else if (x.dia) { var n = +x.dia, j = F.dias.indexOf(n); if (j < 0) F.dias.push(n); else F.dias.splice(j, 1); F.dias.sort(); desenharBloqueio(); }
    else if (x.c) { F[x.c] = x.v; desenharBloqueio(); }
    else if ('horarios' in x) { caixa.hidden = true; painelAntigo(); }
    else if ('ok' in x) {
      var r = { tipo: F.tipo, de: F.de, ate: F.ate, parte: F.parte, motivo: F.motivo, datas: [] };
      if (F.tipo === 'semana') r.dias = F.dias.slice();
      if (r.parte === 'todo') datasDe(F).forEach(function (dt) { if (d.bloqueados.indexOf(dt) < 0) { d.bloqueados.push(dt); r.datas.push(dt); } });
      d.bloqueios.push(r); gravar(d);
    } else if (x.rm) {
      var velho = d.bloqueios.splice(+x.rm, 1)[0];
      d.bloqueados = d.bloqueados.filter(function (dt) { return (velho.datas || []).indexOf(dt) < 0; });
      /* outra regra de dia todo pode cobrir a mesma data */
      d.bloqueios.forEach(function (o) { if (o.parte === 'todo') datasDe(o).forEach(function (dt) { if (d.bloqueados.indexOf(dt) < 0) { d.bloqueados.push(dt); o.datas.push(dt); } }); });
      gravar(d);
    } else if (x.rmd) { d.bloqueados = d.bloqueados.filter(function (dt) { return dt !== x.rmd; }); gravar(d); }
  });
  var quando = window.agwRenderQuando;
  if (quando) window.agwRenderQuando = function () {
    var sel = $('agdHora'), data = $('agdData').value, escolhida = sel.value;
    preencherHorariosNovoAgendamento(); sel.value = escolhida;
    (obterDisponibilidadeOficina().bloqueios || []).forEach(function (r) {
      if (r.parte === 'todo' || datasDe(r).indexOf(data) < 0) return;
      Array.from(sel.options).forEach(function (o) { if (o.value && naParte(o.value, r.parte)) o.remove(); });
    });
    quando.apply(this, arguments);
  };

  /* ===== fornecedores: escolher para quem enviar a lista ===== */
  var forn = el('bq-fundo'); forn.hidden = true;
  var marcado = 0, editando = -1, comPreco = false;
  var fornecedores = function () { if (!Array.isArray(dadosOficina.fornecedores)) dadosOficina.fornecedores = []; return dadosOficina.fornecedores; };
  function desenharForn() {
    var l = fornecedores(), e = l[editando] || { nome: '', tel: '' };
    if (marcado >= l.length) marcado = 0;
    forn.innerHTML = '<div class="bq" role="dialog" aria-modal="true" aria-label="Enviar lista"><h3>Enviar lista para<button type="button" data-fechar aria-label="Fechar">✕</button></h3>' +
      (l.length ? l.map(function (f, i) { return '<div class="fo' + (i === marcado ? ' on' : '') + '"><button type="button" class="fo-n" data-sel="' + i + '" aria-pressed="' + (i === marcado) + '">' + esc(f.nome) + '<small>' + esc(f.tel) + '</small></button><button type="button" data-ed="' + i + '" aria-label="Editar">✎</button><button type="button" data-ap="' + i + '" aria-label="Apagar">🗑</button></div>'; }).join('') : '<p>Nenhum fornecedor ainda. Cadastre o primeiro abaixo.</p>') +
      '<p>' + (editando >= 0 ? 'Editar fornecedor' : 'Novo fornecedor') + '</p><input id="foNome" placeholder="Nome do fornecedor" aria-label="Nome do fornecedor" value="' + esc(e.nome) + '"><input id="foTel" type="tel" inputmode="tel" placeholder="WhatsApp com DDD" aria-label="WhatsApp com DDD" value="' + esc(e.tel) + '"><button type="button" class="bq-link" data-salvar>Salvar fornecedor</button>' +
      '<label class="fo-preco"><input type="checkbox" id="foPreco"' + (comPreco ? ' checked' : '') + '> Incluir os preços na mensagem</label>' +
      (l.length ? '<button type="button" class="bq-ok" data-enviar>Enviar para ' + esc(l[marcado].nome) + '</button>' : '') +
      '<button type="button" class="bq-link" data-outro>Enviar para outro contato</button></div>';
  }
  function texto() {
    var t = montarListaMateriais();
    if (!comPreco) return t;
    var total = 0;
    materiais.forEach(function (m) {
      if (!(m.qtd > 0)) return;
      var v = m.valor * m.qtd; total += v;
      t = t.replace('• ' + m.qtd + 'x ' + m.nome, function (linha) { return linha + ' — R$ ' + v.toFixed(2).replace('.', ','); });
    });
    return t + '\n\n*Total: R$ ' + total.toFixed(2).replace('.', ',') + '*';
  }
  async function salvarForn() { try { await salvarNoBanco(); } catch (e) { mostrarToast('Não foi possível salvar o fornecedor.', 'erro'); } }
  var enviarAntigo = window.compartilharListaMateriais;
  window.compartilharListaMateriais = function () {
    if (!montarListaMateriais()) return enviarAntigo();
    editando = -1; forn.hidden = false; desenharForn();
  };
  forn.addEventListener('change', function (e) { if (e.target.id === 'foPreco') comPreco = e.target.checked; });
  forn.addEventListener('click', function (e) {
    if (e.target === forn) { forn.hidden = true; return; }
    var b = e.target.closest('button'); if (!b) return;
    var x = b.dataset, l = fornecedores();
    if ('fechar' in x) forn.hidden = true;
    else if (x.sel) { marcado = +x.sel; desenharForn(); }
    else if (x.ed) { editando = +x.ed; desenharForn(); $('foNome').focus(); }
    else if (x.ap) { if (b.dataset.ok) { l.splice(+x.ap, 1); editando = -1; salvarForn(); desenharForn(); } else { b.dataset.ok = '1'; b.textContent = 'Apagar?'; } }
    else if ('salvar' in x) {
      var nome = $('foNome').value.trim(), tel = $('foTel').value.trim(), num = tel.replace(/\D/g, '');
      if (!nome || num.length < 10) { mostrarToast('Informe o nome e o WhatsApp com DDD.', 'aviso'); return; }
      if (editando >= 0) l[editando] = { nome: nome, tel: tel }; else { l.push({ nome: nome, tel: tel }); marcado = l.length - 1; }
      editando = -1; salvarForn(); desenharForn();
    } else if ('enviar' in x) {
      var n = l[marcado].tel.replace(/\D/g, ''); if (n.length <= 11) n = '55' + n;
      window.open('https://wa.me/' + n + '?text=' + encodeURIComponent(texto()), '_blank');
    } else if ('outro' in x) window.open('https://wa.me/?text=' + encodeURIComponent(texto()), '_blank');
  });

  /* ===== descanso de tela ===== */
  var tela = el('dt', '<div class="dt-hora"></div><div class="dt-data"></div><svg viewBox="0 30 320 120" aria-hidden="true"><defs><clipPath id="dtc"><rect class="dt-tinta" x="10" height="190" width="300"/></clipPath></defs><path class="dt-base" d="M30 125q0-25 30-28l35-5q30-35 65-35h30q35 0 60 37l30 8q15 5 12 28H30z"/><path class="dt-cor" clip-path="url(#dtc)" d="M30 125q0-25 30-28l35-5q30-35 65-35h30q35 0 60 37l30 8q15 5 12 28H30z"/><g fill="#000" stroke="#ccc" stroke-width="4"><circle cx="90" cy="130" r="17"/><circle cx="240" cy="130" r="17"/></g></svg><div class="dt-info"></div><div class="dt-nota">Toque para voltar</div>');
  tela.hidden = true;
  var k = 0, giro, ultimo = Date.now(), minutos = 2;
  try { var m = localStorage.getItem('ap_descanso'); if (m !== null) minutos = +m; } catch (e) {}
  function infos() {
    var hoje = _hojeISO(), am = new Date(); am.setDate(am.getDate() + 1); am = dataISO(am);
    var ags = coletarAgendamentos().map(function (x) { return x.item; }).filter(agdAtivo);
    var prox = ags.filter(function (i) { var q = _agdDataHora(i); return q && q > new Date(); })[0];
    var modelo = function (i) { return (i.veiculo || {}).modelo || 'Veículo'; };
    var st = function (rx) { return (historico || []).filter(function (i) { return !isRegistroVenda(i) && rx.test(String(i.status || '').toLowerCase()) && (i.agendamento || {}).data === hoje; }); };
    var serv = (historico || []).filter(function (i) { return /execu|andamento/i.test(i.status || ''); }), prontos = st(/conclu|pronto/);
    var amanha = ags.filter(function (i) { return i.agendamento.data === am; });
    var livre = listarProximasDatasDisponiveis(obterDisponibilidadeOficina(), 60).filter(function (dt) { return dt > hoje && !ags.some(function (i) { return i.agendamento.data === dt; }); })[0];
    return [
      ['Próximo serviço', prox ? (prox.agendamento.hora || '') + ' · ' + modelo(prox) : 'Nada agendado', prox ? br(prox.agendamento.data) + ' · ' + ((prox.veiculo || {}).tipo_servico || '') : ''],
      ['Em serviço agora', serv.length + ' veículo(s)', serv.map(modelo).join(' · ')],
      ['Agenda de amanhã', amanha.length + ' serviço(s)', amanha.map(function (i) { return (i.agendamento.hora || '') + ' ' + modelo(i); }).join(' · ')],
      ['Prontos hoje', prontos.length + ' veículo(s)', prontos.map(modelo).join(' · ')],
      ['Próximo dia livre', livre ? br(livre) : 'Consulte a agenda', 'Aceita novos agendamentos'],
      [nomeOficina(), '@car.aldinei', 'Mimoso · Sátiro Dias']
    ];
  }
  function passar() {
    var agora = new Date(), lista = infos(), x = lista[k++ % lista.length];
    tela.querySelector('.dt-hora').textContent = agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    tela.querySelector('.dt-data').textContent = agora.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
    tela.querySelector('.dt-info').innerHTML = '<small>' + esc(x[0]) + '</small><b>' + esc(x[1]) + '</b><small>' + esc(x[2]) + '</small>';
  }
  function acordar(e) {
    ultimo = Date.now();
    if (tela.hidden) return;
    if (e.type === 'click' || e.type === 'keydown') { e.preventDefault(); e.stopPropagation(); tela.hidden = true; clearInterval(giro); }
  }
  ['click', 'keydown', 'pointerdown', 'mousemove', 'touchstart', 'touchmove', 'wheel'].forEach(function (t) { addEventListener(t, acordar, true); });
  setInterval(function () {
    if (minutos && tela.hidden && !tour && logado() && !document.hidden && Date.now() - ultimo > minutos * 60000) { tela.hidden = false; k = 0; passar(); giro = setInterval(passar, 3000); }
  }, 5000);

  /* ===== tour de primeiro acesso ===== */
  var PASSOS = [
    ['Bem-vindo!', 'Em poucos passos você conhece o sistema. Pode pular quando quiser.', 'dashboard'],
    ['Sua oficina', 'Em Config, coloque nome, telefone, logo e chave Pix. Escolha também tema e layout.', 'config'],
    ['Clientes', 'Cadastre nome, telefone e veículo, e veja o histórico de cada um.', 'clientes'],
    ['Orçamentos', 'Em Materiais, monte a lista, gere o PDF e envie pelo WhatsApp.', 'materiais'],
    ['Agenda', 'Marque serviços, bloqueie dias e avise o cliente.', 'agenda'],
    ['Loja e vitrine', 'Cadastre produtos e serviços e divulgue o link da sua página.', 'loja'],
    ['Vendas e gastos', 'Registre o que entra e o que sai para ver o lucro.', 'gastos'],
    ['Tudo pronto', 'Comece cadastrando seu primeiro cliente.', 'dashboard']];
  var tour = null, p = 0;
  function passo() {
    var x = PASSOS[p];
    if (x[2] !== 'config') mostrarAba(x[2]);
    document.querySelectorAll('.tour-alvo').forEach(function (a) { a.classList.remove('tour-alvo'); });
    document.querySelectorAll('#appSidebar button, #bottom-nav button, #appSidebar a, #bottom-nav a').forEach(function (b) {
      var t = (b.getAttribute('data-args') || '') + ' ' + (b.getAttribute('data-acao') || '') + ' ' + b.textContent.toLowerCase();
      if (t.indexOf(x[2] === 'config' ? 'config' : '"' + x[2] + '"') >= 0) { b.classList.add('tour-alvo'); if (b.closest('#bottom-nav')) b.scrollIntoView({ inline: 'center', block: 'nearest' }); }
    });
    tour.innerHTML = '<div class="tour" role="dialog" aria-live="polite"><small>Passo ' + (p + 1) + ' de ' + PASSOS.length + '</small><h3>' + x[0] + '</h3><p>' + x[1] + '</p><div><button type="button" data-t="pular">Pular</button><button type="button" data-t="voltar"' + (p ? '' : ' disabled') + '>Voltar</button><button type="button" class="ok" data-t="ir">' + (p === PASSOS.length - 1 ? 'Começar' : 'Próximo') + '</button></div></div>';
  }
  function fimTour() {
    tour.remove(); tour = null; ultimo = Date.now();
    document.querySelectorAll('.tour-alvo').forEach(function (a) { a.classList.remove('tour-alvo'); });
    mostrarAba('dashboard');
    try { localStorage.setItem('tour_visto', '1'); } catch (e) {}
    try { supabaseClient.auth.updateUser({ data: { tour_visto: true } }); } catch (e) {}
  }
  window.iniciarTour = function () {
    if (tour) return; p = 0; tour = el('tour-fundo');
    tour.addEventListener('click', function (e) {
      var t = e.target.dataset.t; if (!t) return;
      if (t === 'pular' || (t === 'ir' && p === PASSOS.length - 1)) return fimTour();
      p += t === 'ir' ? 1 : -1; passo();
    });
    passo();
  };
  /* só para conta criada há pouco que ainda não viu */
  var olhar = setInterval(async function () {
    if (!logado()) return;
    clearInterval(olhar); desenharMarca();
    try {
      if (localStorage.getItem('tour_visto')) return;
      var u = (await supabaseClient.auth.getUser()).data.user;
      if (u && !(u.user_metadata || {}).tour_visto && Date.now() - new Date(u.created_at) < 7 * 86400000) window.iniciarTour();
    } catch (e) { console.warn('tour', e); }
  }, 1500);

  document.addEventListener('change', function (e) {
    if (e.target.id === 'apDescanso') { minutos = +e.target.value; try { localStorage.setItem('ap_descanso', minutos); } catch (x) {} }
  });
  document.addEventListener('click', function (e) { if (e.target.id === 'apTour') { fecharModalOficina(); window.iniciarTour(); } });
  if ($('apDescanso')) $('apDescanso').value = minutos;
  desenharMarca();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciarExtras); else iniciarExtras();
