/* Novo layout: login com painel animado, e Resumo passo a passo */
(function () {
  var $ = function (id) { return document.getElementById(id); };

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

  function montar() {
  [login, passos].forEach(function (f) { try { f(); } catch (e) { console.warn('novo layout', e); } });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar); else montar();
})();
