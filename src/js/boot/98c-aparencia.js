/* Temas e layouts escolhidos em Configurações > Aparência; rolagem da aba Clientes */
(function () {
  /* nome, claro?, fundo, cartão, linha, texto, texto fraco, destaque, destaque escuro */
  var TEMAS = {
    claro: ['Claro', 1, '#f4f6fa', '#ffffff', '#e2e8f0', '#0f172a', '#56627a', '#c81e1e', '#991b1b'],
    escuro: ['Escuro', 0, '#0e1116', '#1b212b', '#343c49', '#f5f7fa', '#aeb7c4', '#c81e1e', '#991b1b'],
    vinho: ['Preto e vinho', 0, '#150b0d', '#221014', '#3a1d23', '#fbf4f5', '#c9a9ae', '#b9151c', '#8f0f16'],
    marinho: ['Azul-marinho', 0, '#0b1426', '#14213b', '#2a3a5e', '#eef3ff', '#a9b8d8', '#1d4ed8', '#1e3a8a'],
    laranja: ['Grafite e laranja', 0, '#17181a', '#242629', '#3a3d42', '#f6f6f6', '#b7babf', '#c2550a', '#8f3d05'],
    verde: ['Verde', 0, '#0b1712', '#13261e', '#254538', '#eefaf4', '#a5c4b5', '#15803d', '#0f5c2c'],
    dourado: ['Preto e dourado', 0, '#0c0b08', '#1a1812', '#38321f', '#faf6e9', '#c4bb9c', '#8a6a12', '#64490a'],
    sol: ['Sol forte', 1, '#ffffff', '#f0f0f0', '#555555', '#000000', '#222222', '#000000', '#000000']
  };
  var LAYOUTS = { A: 'Lateral', B: 'Menu no topo', C: 'Compacto', D: 'Botões grandes', E: 'Menu à direita', F: 'Menu flutuante', G: 'Foco central', H: 'Carros primeiro' };
  var $ = function (id) { return document.getElementById(id); };
  var ler = function (k, padrao, lista) { try { var v = localStorage.getItem(k); return lista[v] ? v : padrao; } catch (e) { return padrao; } };
  var tema = ler('ap_tema', 'vinho', TEMAS), layout = ler('ap_layout', 'A', LAYOUTS);
  var estilo = document.createElement('style'); document.head.appendChild(estilo);

  function pintar() {
    var t = TEMAS[tema], claro = !!t[1], h = document.documentElement;
    /* --d0..--d4: fundos escuros fixos (menu lateral, login, janelas) */
    var d = claro ? ['#0b0d12', '#12151c', '#1b212b', '#252c38', '#343c49'] : [t[2], t[2], t[3], t[3], t[4]];
    h.setAttribute('data-theme', claro ? 'light' : 'dark'); h.setAttribute('data-cor', tema); h.setAttribute('data-layout', layout);
    var v = { bg: t[2], 'bg-2': t[2], surface: t[3], line: t[4], 'line-2': t[4], ink: t[5], 'ink-2': t[5], muted: t[6], 'muted-2': t[6], brand: t[7], 'brand-2': t[8],
      chrome: claro ? t[3] : t[2], 'chrome-2': t[3], 'chrome-line': t[4], 'chrome-ink': t[5], 'chrome-muted': t[6], d0: d[0], d1: d[1], d2: d[2], d3: d[3], d4: d[4] };
    estilo.textContent = 'html:root[data-cor][data-theme]{' + Object.keys(v).map(function (k) { return '--' + k + ':' + v[k] + '!important'; }).join(';') + ';color-scheme:' + (claro ? 'light' : 'dark') + '}' +
      (tema === 'sol' ? 'html[data-cor="sol"] .ini-lucro,html[data-cor="sol"] .ini-lucro .ini-mini{background:#ffd400!important;color:#000!important}' : '');
    posicionarMenu();
    var meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.content = v.chrome;
  }
  /* posição do menu no computador: estilo direto no elemento, porque o CSS antigo do menu tem prioridade maior */
  var USADAS = ['position','top','left','right','bottom','width','max-width','min-width','height','min-height','transform','flex-direction','overflow-x','z-index','border-radius','box-shadow'];
  function posicionarMenu() {
    var m = $('appSidebar'); if (!m) return;
    USADAS.forEach(function (k) { m.style.removeProperty(k); });
    if (innerWidth < 993) return;
    var p = { 'z-index': '300' };
    var barra = { position: 'fixed', width: 'auto', 'max-width': 'none', 'min-width': '0', height: '64px', 'min-height': '64px', transform: 'none', 'flex-direction': 'row', 'overflow-x': 'auto' };
    if (layout === 'B') Object.assign(p, barra, { top: '0', left: '0', right: '0', bottom: 'auto', width: '100%' });
    if (layout === 'F') Object.assign(p, barra, { top: 'auto', left: '50%', right: 'auto', bottom: '14px', transform: 'translateX(-50%)', width: 'max-content', 'max-width': 'calc(100% - 28px)', 'border-radius': '22px', 'box-shadow': '0 12px 40px rgba(0,0,0,.45)' });
    if (layout === 'C' || layout === 'G') Object.assign(p, { width: '76px', 'min-width': '76px', 'max-width': '76px' });
    if (layout === 'E') Object.assign(p, { left: 'auto', right: '0' });
    Object.keys(p).forEach(function (k) { m.style.setProperty(k, p[k], 'important'); });
  }
  window.addEventListener('resize', posicionarMenu);

  function opcoes() {
    var botao = function (tipo, k, nome, amostra) {
      var on = (tipo === 'tema' ? tema : layout) === k;
      return '<button type="button" class="ap-op' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-' + tipo + '="' + k + '">' + amostra + '<span>' + nome + '</span></button>';
    };
    if (!$('apTemas')) return;
    $('apTemas').innerHTML = Object.keys(TEMAS).map(function (k) { var t = TEMAS[k]; return botao('tema', k, t[0], '<i style="background:linear-gradient(90deg,' + t[2] + ' 34%,' + t[3] + ' 34% 66%,' + t[7] + ' 66%)"></i>'); }).join('');
    $('apLayouts').innerHTML = Object.keys(LAYOUTS).map(function (k) { return botao('layout', k, LAYOUTS[k], '<i class="ap-l ap-' + k + '"></i>'); }).join('');
    var r = $('cfgRes-aparencia'); if (r) r.textContent = TEMAS[tema][0] + ' · ' + LAYOUTS[layout];
  }
  function guardar() { try { localStorage.setItem('ap_tema', tema); localStorage.setItem('ap_layout', layout); } catch (e) {} pintar(); opcoes(); setTimeout(ajustarClientes, 50); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.ap-op'); if (!b) return;
    if (b.dataset.tema) tema = b.dataset.tema; else layout = b.dataset.layout;
    guardar();
  });
  window.obterTemaAtual = function () { return TEMAS[tema][1] ? 'light' : 'dark'; };
  window.aplicarTema = function () { pintar(); };
  window.definirTemaApp = function (v) { tema = v === 'light' ? 'claro' : 'escuro'; guardar(); };
  window.alternarTemaApp = function () { abrirModalOficina(); cfgAbrir('aparencia'); };
  var abrir = window.abrirModalOficina;
  if (abrir) window.abrirModalOficina = function () { abrir.apply(this, arguments); opcoes(); };

  /* Clientes: só a lista rola; título, busca e ficha ficam parados */
  function ajustarClientes() {
    var caixa = $('cliCaixa'), lista = $('listaClientes');
    if (!caixa || !lista || !lista.offsetParent) return;
    var nav = $('bottom-nav'), base = layout === 'F' && innerWidth >= 993 ? 96 : 12;
    if (nav && nav.offsetParent !== null || nav && getComputedStyle(nav).display !== 'none') {
      var r = nav.getBoundingClientRect(); if (r.height && r.top > innerHeight / 2) base += r.height;
    }
    window.scrollTo(0, 0);
    var z = layout === 'C' ? .88 : 1;
    lista.style.maxHeight = Math.max(200, innerHeight - lista.getBoundingClientRect().top - base) / z + 'px';
    var det = $('cliDetalhe'); if (det) det.style.maxHeight = innerWidth >= 993 ? Math.max(200, innerHeight - det.getBoundingClientRect().top - base) / z + 'px' : '';
  }
  var aba = window.mostrarAba;
  if (aba) window.mostrarAba = function (nome) {
    var r = aba.apply(this, arguments);
    document.body.classList.toggle('na-clientes', nome === 'clientes');
    if (nome === 'clientes') setTimeout(ajustarClientes, 80);
    return r;
  };
  var lista = window.renderClientes;
  if (lista) window.renderClientes = function () { lista.apply(this, arguments); var d = $('cliDetalhe'); if (d && d.offsetParent) ajustarClientes(); else if ($('listaClientes').offsetParent) ajustarClientes(); };
  window.addEventListener('resize', ajustarClientes);
  pintar(); opcoes();
})();
