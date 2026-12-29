/* Novo layout: login com painel animado, Resumo passo a passo e Início 3C */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var brl = function (v) { return (v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); };

  function login() {
    var ov = $('loginOverlay'); if (!ov) return;
    var cenas = [['Agenda', 'Os serviços do dia', ['08:00 · Gol, pintura', 'Em serviço'], ['10:30 · Uno, polimento', 'Pronto']],
      ['Orçamento', 'Monte e envie pelo WhatsApp', ['Materiais', 'R$ 90,00'], ['Total', 'R$ 850,00']],
      ['Revisões', 'Avise o cliente na hora certa', ['Troca de óleo', 'em 3 dias'], ['Lembrete', 'WhatsApp']],
      ['Loja', 'Vendas e estoque', ['Cera automotiva', '8 un.'], ['Venda no balcão', 'Pix']],
      ['Financeiro', 'Quanto entrou e quanto saiu', ['Entrou', 'R$ 4.200'], ['Lucro', 'R$ 2.850']]];
    var p = document.createElement('div'); p.id = 'loginPainel';
    p.innerHTML = '<div class="lp-marca">ALDINEI<span>CAR</span></div><div class="lp-frase">Do orçamento à entrega, tudo em um só lugar.</div><div class="lp-palco">' +
      cenas.map(function (c, i) {
        return '<div class="lp-cena" style="animation-delay:' + i * 4 + 's"><b>' + c[0] + '</b><small>' + c[1] + ' (exemplo)</small>' +
          c.slice(2).map(function (l) { return '<p><span>' + l[0] + '</span><strong>' + l[1] + '</strong></p>'; }).join('') + '</div>';
      }).join('') + '</div>';
    ov.insertBefore(p, ov.firstChild);
    var email = $('loginEmail'), senha = $('loginPassword'); if (!email || !senha) return;
    email.autocomplete = 'username'; senha.autocomplete = 'current-password';
    var ver = document.createElement('button'); ver.type = 'button'; ver.className = 'lp-ver'; ver.textContent = 'Mostrar senha';
    ver.onclick = function () { var v = senha.type === 'password'; senha.type = v ? 'text' : 'password'; ver.textContent = v ? 'Ocultar senha' : 'Mostrar senha'; };
    senha.after(ver);
    [email, senha].forEach(function (el) {
      el.addEventListener('keydown', function (e) {
        var b = e.key === 'Enter' && document.querySelector('#loginForm button:not(.lp-ver)');
        if (b && !b.disabled) b.click();
      });
    });
  }

  function passos() {
    var r = document.querySelector('.resumo'), folha = r && r.querySelector('.orc-folha'); if (!folha) return;
    var marca = function (el, n) { if (el) el.setAttribute('data-passo', n); };
    var linha = function (id) { return $(id) && $(id).closest('.folha-linha'); };
    [['clienteNome', 'clienteTel', 'clienteCidade', 'clienteEndereco'], ['veiculoModelo', 'veiculoPlaca', 'veiculoAno', 'veiculoCor'], ['nomeAvaliador', 'tipoServico'], ['valorCliente']]
      .forEach(function (ids, i) { ids.forEach(function (id) { marca(linha(id), i + 1); }); });
    marca($('folhaItens'), 3); marca(r.querySelector('.folha-fotos'), 3);
    marca(r.querySelector('.folha-interno'), 4); marca(r.querySelector('.folha-acoes'), 4);
    var barra = document.createElement('div'); barra.className = 'passo-barra';
    var nav = document.createElement('div'); nav.className = 'passo-nav';
    nav.innerHTML = '<button type="button">Voltar</button><button type="button">Continuar</button>';
    var atual = 1;
    function ir(n) {
      atual = Math.min(4, Math.max(1, n)); r.setAttribute('data-p', atual);
      Array.prototype.forEach.call(barra.children, function (b, i) { b.className = i < atual ? 'feito' : ''; });
      nav.children[0].disabled = atual === 1; nav.children[1].style.visibility = atual === 4 ? 'hidden' : '';
    }
    ['Cliente', 'Veículo', 'Serviço', 'Valor'].forEach(function (t, i) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = function () { ir(i + 1); }; barra.appendChild(b);
    });
    nav.children[0].onclick = function () { ir(atual - 1); }; nav.children[1].onclick = function () { ir(atual + 1); };
    folha.before(barra); r.appendChild(nav); ir(1);
  }

  function inicio() {
    var aba = $('aba-dashboard'); if (!aba || typeof calcularDadosPorPeriodo !== 'function') return;
    var box = document.createElement('div'); box.id = 'inicio3c'; var topo = aba.querySelector('.dash-hero-top'); if (topo) topo.after(box); else aba.prepend(box);
    var antigo = atualizarDashMobileUI;
    atualizarDashMobileUI = function (dados, ini, fim) {
      antigo(dados, ini, fim);
      try { desenhar(dados); } catch (e) { console.warn('Início 3C', e); }
    };
    function desenhar(d) {
      var entrou = (d.totalFatOrc || 0) + (d.totalServicos || 0) + (d.totalVendas || 0), saiu = (d.totalMat || 0) + (d.totalGastos || 0);
      var oculto = typeof __dashValoresOcultos !== 'undefined' && __dashValoresOcultos;
      var val = function (v) { return oculto ? 'R$ •••••' : brl(v); };
      var dias = [];
      for (var i = 6; i >= 0; i--) {
        var a = new Date(); a.setDate(a.getDate() - i); a.setHours(0, 0, 0, 0);
        var z = new Date(a); z.setHours(23, 59, 59, 999);
        var x = calcularDadosPorPeriodo(a, z);
        dias.push({ n: a.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', ''), v: x.totalFatOrc + x.totalServicos + x.totalVendas });
      }
      var max = Math.max.apply(null, dias.map(function (k) { return k.v; })) || 1;
      box.innerHTML = '<div class="c3-nums">' + [['Entrou', entrou, 'bom'], ['Saiu', saiu, 'ruim'], ['Lucro', entrou - saiu, '']].map(function (k) {
          return '<div class="c3-card"><small>' + k[0] + ' no período</small><strong class="' + k[2] + '">' + val(k[1]) + '</strong></div>';
        }).join('') + '</div><div class="c3-baixo"><div class="c3-card"><b>Faturamento dos últimos 7 dias</b><div class="c3-graf">' + dias.map(function (k) {
          return '<div title="' + val(k.v) + '"><i style="height:' + Math.round(k.v / max * 130) + 'px"></i>' + k.n + '</div>';
        }).join('') + '</div></div></div>';
    }
  }

  function montar() {
  [login, passos, inicio].forEach(function (f) { try { f(); } catch (e) { console.warn('novo layout', e); } });
  /* o tema escuro é aplicado uma vez; depois vale a escolha da pessoa */
  try { if (!localStorage.getItem('layout3c')) { aplicarTema('dark'); localStorage.setItem('layout3c', '1'); } } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar); else montar();
})();
