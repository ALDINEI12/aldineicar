/* ======================================================================
   Eventos declarados no HTML por atributos data-*  (substitui onclick="..." etc.)

   Como funciona
   -------------
     <button data-acao="salvarOrcamento">          ->  salvarOrcamento()
     <button data-acao="alterarStatus"
             data-args='[3,"pago",{"$":"this"}]'>  ->  alterarStatus(3, "pago", <o botão>)
     <input  data-acao-input="atualizarResumo">    ->  no evento "input"
     <input  data-acao-change="x" data-args-change='[{"$":"this.value"}]'>

   Atributos por evento:  click = data-acao / data-args
                          change = data-acao-change / data-args-change
                          input  = data-acao-input  / data-args-input
                          keyup  = data-acao-keyup  / data-args-keyup

   Argumentos: texto, número, true/false/null, ou {"$":"this"} (o elemento que tem o
   atributo), {"$":"this.value"}, {"$":"event"}. Ação especial "@clicar" com o id de
   outro elemento faz o clique nele (ex.: abrir o seletor de arquivo).

   Este arquivo precisa ser o PRIMEIRO listener de "click" no document (por isso o 00b):
   os onclick="..." antigos rodavam antes de qualquer listener do document, e a ordem
   foi mantida. A função é procurada pelo nome NA HORA do clique (window[nome]), então
   os "remendos" que trocam funções em tempo de execução continuam valendo.

   Onde o onclick="..." continua: botões que o JS lê/estiliza pelo atributo
   (menu lateral, barra inferior, "mais"), botões reatribuídos via .onclick no JS e o
   HTML gerado dentro de textos do JS. Veja docs/EVENTOS.md.
   ====================================================================== */
(function () {
  'use strict';

  function resolver(a, el, ev) {
    if (a && typeof a === 'object' && typeof a.$ === 'string') {
      var partes = a.$.split('.');
      var v = partes[0] === 'this' ? el : ev;
      for (var i = 1; i < partes.length; i++) { if (v == null) return undefined; v = v[partes[i]]; }
      return v;
    }
    return a;
  }

  function executar(el, ev, nome, argsTexto) {
    var args = argsTexto ? JSON.parse(argsTexto) : [];
    args = args.map(function (a) { return resolver(a, el, ev); });
    if (nome === '@clicar') { document.getElementById(args[0]).click(); return; }
    var fn = window[nome];
    if (typeof fn !== 'function') throw new ReferenceError(nome + ' is not defined');
    fn.apply(undefined, args);   // chamada simples, como no onclick antigo
  }

  function relatar(e) {
    if (typeof window.reportError === 'function') window.reportError(e);
    else setTimeout(function () { throw e; });
  }

  [['click', ''], ['change', '-change'], ['input', '-input'], ['keyup', '-keyup']].forEach(function (par) {
    var tipo = par[0], attrAcao = 'data-acao' + par[1], attrArgs = 'data-args' + par[1];
    document.addEventListener(tipo, function (ev) {
      // caminho do evento, de dentro para fora (igual à ordem dos onclick antigos)
      var cadeia = [];
      for (var el = ev.target; el && el.nodeType === 1; el = el.parentElement) {
        if (el.hasAttribute(attrAcao)) cadeia.push(el);
      }
      for (var i = 0; i < cadeia.length; i++) {
        try { executar(cadeia[i], ev, cadeia[i].getAttribute(attrAcao), cadeia[i].getAttribute(attrArgs)); }
        catch (e) { relatar(e); }          // um erro não impede os próximos, como no navegador
        if (ev.cancelBubble) break;        // stopPropagation() dentro da ação
      }
      // Se alguma ação chamou stopPropagation(), o onclick antigo (no elemento) impedia que
      // QUALQUER listener do document/window recebesse o evento. Como aqui já estamos no
      // document, bloqueamos também os listeners que vêm depois deste.
      if (ev.cancelBubble) ev.stopImmediatePropagation();
    });
  });
})();
