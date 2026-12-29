/* Tela inicial (lucro, próximo serviço, carros) e tema único preto e vinho */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };

  var temaOriginal = window.aplicarTema;
  window.obterTemaAtual = function () { return 'dark'; };
  if (temaOriginal) window.aplicarTema = function () { temaOriginal('dark'); };

  function lucroSemana() {
    var ini = new Date(); ini.setDate(ini.getDate() - 6); ini.setHours(0, 0, 0, 0);
    var fim = new Date(); fim.setHours(23, 59, 59, 999);
    var d = calcularDadosPorPeriodo(ini, fim);
    return (d.totalFatOrc || 0) + (d.totalServicos || 0) + (d.totalVendas || 0) - (d.totalMat || 0) - (d.totalGastos || 0);
  }

  function proximo() {
    var limite = Date.now() - 30 * 60000;
    var x = coletarAgendamentos().filter(function (o) {
      var q = _agdDataHora(o.item); return q && agdAtivo(o.item) && !/exec/i.test(o.item.status || '') && q.getTime() >= limite;
    })[0];
    var box = $('iniProximo');
    if (!x) { box.innerHTML = '<small>Próximo serviço</small><span class="ini-hora">Nada agendado</span><small>Toque em + Agendamento para marcar um serviço.</small>'; return; }
    var it = x.item, ag = it.agendamento, cli = it.cliente || {}, vei = it.veiculo || {};
    var dia = ag.data === _hojeISO() ? '' : ag.data.slice(8, 10) + '/' + ag.data.slice(5, 7) + ' ';
    var tel = String(cli.tel || '').replace(/\D/g, '');
    if (tel.length === 10 || tel.length === 11) tel = '55' + tel;
    var oficina = (dadosOficina && dadosOficina.nome) || 'ALDINEICAR';
    var msg = 'Olá ' + (cli.nome || '') + '! Lembrando do seu serviço dia ' + ag.data.split('-').reverse().join('/') + (ag.hora ? ' às ' + ag.hora : '') + ' — ' + oficina;
    box.innerHTML = '<small>Próximo serviço</small><span class="ini-hora">' + esc(dia + (ag.hora || '')) + ' · ' + esc(vei.modelo || 'Veículo') + '</span><small>' +
      esc([cli.nome, vei.tipo_servico].filter(Boolean).join(' · ')) + '</small>' +
      (tel ? '<a class="ini-zap" target="_blank" rel="noopener" href="https://wa.me/' + tel + '?text=' + encodeURIComponent(msg) + '">Avisar no WhatsApp</a>' : '');
  }

  function carros() {
    var hoje = _hojeISO(), ha7 = Date.now() - 7 * 86400000, lista = [];
    (Array.isArray(historico) ? historico : []).forEach(function (h) {
      if (!h || isRegistroVenda(h)) return;
      var st = String(h.status || '').toLowerCase(), ag = h.agendamento || {};
      var recente = ag.data && ag.data <= hoje && new Date(ag.data + 'T23:59').getTime() >= ha7;
      var tipo = /execu|andamento/.test(st) ? ['Em serviço', '#b4530a', 66, 0]
        : /conclu|pronto|finaliz/.test(st) && recente ? ['Pronto', '#15803d', 100, 1]
        : recente && agdAtivo(h) ? ['Aguardando', '#1d4ed8', 20, 2] : null;
      if (tipo) lista.push({ h: h, t: tipo });
    });
    lista.sort(function (a, b) { return a.t[3] - b.t[3]; });
    $('iniCarros').innerHTML = lista.length ? lista.slice(0, 6).map(function (o) {
      var v = o.h.veiculo || {}, nome = v.modelo || (o.h.cliente || {}).nome || 'Veículo';
      return '<button type="button" class="ini-carro" data-acao="mostrarAba" data-args=\'["agenda"]\' style="--c:' + o.t[1] + '"><span class="ini-letra">' + esc(nome.charAt(0).toUpperCase()) + '</span>' +
        '<span class="ini-info"><span class="ini-linha"><b>' + esc(nome + (v.tipo_servico ? ' · ' + v.tipo_servico : '')) + '</b><span>' + o.t[0] + '</span></span><span class="ini-barra"><i style="width:' + o.t[2] + '%"></i></span></span></button>';
    }).join('') : '<small>Nenhum carro na oficina agora.</small>';
  }

  function desenhar() {
    if (!$('iniValor')) return;
    var agora = new Date(), h = agora.getHours();
    var data = agora.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).replace('-feira', '');
    $('iniData').textContent = data.charAt(0).toUpperCase() + data.slice(1);
    var nome = (typeof dadosOficina !== 'undefined' && dadosOficina && dadosOficina.nome) || 'oficina';
    $('iniOla').textContent = (h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite') + ', ' + nome;
    var oculto = typeof __dashValoresOcultos !== 'undefined' && __dashValoresOcultos;
    var v = lucroSemana();
    $('iniValor').textContent = oculto ? 'R$ •••••' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: v % 1 ? 2 : 0 });
    $('iniOlho').textContent = oculto ? 'Mostrar' : 'Ocultar';
    proximo(); carros();
  }
  function seguro() { try { desenhar(); } catch (e) { console.warn('Tela inicial', e); } }

  var antes = window.atualizarDashMobileUI;
  window.atualizarDashMobileUI = function () { if (antes) antes.apply(this, arguments); seguro(); };
  var render = window.renderDashboard;
  if (render) window.renderDashboard = function () { render.apply(this, arguments); seguro(); };
  var olho = window.toggleDashValores;
  if (olho) window.toggleDashValores = function () { olho.apply(this, arguments); seguro(); };

  function iniciar() { window.aplicarTema('dark'); seguro(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
  setInterval(function () { var a = $('aba-dashboard'); if (a && a.style.display !== 'none' && !document.hidden) seguro(); }, 60000);
})();
