/* ======================================================================
   Inicialização — Tema claro/escuro e ajustes de estilo
   (instruções executadas na ordem original do script)
   ====================================================================== */

(function initTema() {
  function go() { aplicarTema(obterTemaAtual()); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go);
  else go();
})();

(function patchAplicarTema() {
  var orig = window.aplicarTema;
  if (typeof orig !== 'function') return;
  window.aplicarTema = function(tema) {
    orig(tema);
    setTimeout(corrigirBotoesTemaEscuro, 50);
    setTimeout(corrigirBotoesTemaEscuro, 400);
  };
})();

// após trocar de aba, reaplicar
(function patchMostrarAbaTema() {
  var orig = window.mostrarAba;
  if (typeof orig !== 'function') return;
  window.mostrarAba = function(nome) {
    var r = orig.apply(this, arguments);
    if (document.documentElement.getAttribute('data-theme') === 'dark') {
      setTimeout(corrigirBotoesTemaEscuro, 80);
    }
    return r;
  };
})();

(function() {
  var tries = 0;
  function bind() {
    if (typeof window.renderAgenda !== 'function') {
      if (tries++ < 40) setTimeout(bind, 200);
      return;
    }
    var orig = window.renderAgenda;
    if (orig.__darkPatched) return;
    window.renderAgenda = function() {
      var r = orig.apply(this, arguments);
      setTimeout(corrigirCalendarioEscuro, 30);
      return r;
    };
    window.renderAgenda.__darkPatched = true;
  }
  bind();
})();

(function() {
  var orig = window.mostrarAba;
  if (typeof orig !== 'function') return;
  window.mostrarAba = function(nome) {
    var r = orig.apply(this, arguments);
    if (nome === 'vitrine' && document.documentElement.getAttribute('data-theme') === 'dark') {
      setTimeout(corrigirVitrineEscuro, 50);
      setTimeout(corrigirVitrineEscuro, 300);
    }
    return r;
  };
})();

(function() {
  var o = window.mostrarAba;
  if (typeof o !== 'function' || o.__legibPatched) return;
  window.mostrarAba = function(nome) {
    var r = o.apply(this, arguments);
    if (document.documentElement.getAttribute('data-theme') === 'dark') {
      setTimeout(forcarLegibilidadeEscuro, 60);
      setTimeout(forcarLegibilidadeEscuro, 250);
    }
    return r;
  };
  window.mostrarAba.__legibPatched = true;
})();

appGarantirEstilosExtra();

document.addEventListener('DOMContentLoaded', appGarantirEstilosExtra);

