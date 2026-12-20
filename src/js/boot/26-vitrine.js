/* ======================================================================
   Inicialização — Vitrine pública e modo cliente
   (instruções executadas na ordem original do script)
   ====================================================================== */

// Bloqueia agendar / trocar abas se fechada
(function patchVitrineFechadaGuards() {
  function bloquearSeFechada() {
    if (window.__vitrinePublicaFechada) {
      alert('Esta vitrine está fechada no momento.');
      return true;
    }
    return false;
  }
  var tryPatch = function() {
    if (typeof window.abrirModalOrcamentoCliente === 'function' && !window.abrirModalOrcamentoCliente.__fechadaGuard) {
      var orig = window.abrirModalOrcamentoCliente;
      window.abrirModalOrcamentoCliente = function() {
        if (bloquearSeFechada()) return;
        return orig.apply(this, arguments);
      };
      window.abrirModalOrcamentoCliente.__fechadaGuard = true;
    }
    if (typeof window.vitrineMostrarAba === 'function' && !window.vitrineMostrarAba.__fechadaGuard) {
      var orig2 = window.vitrineMostrarAba;
      window.vitrineMostrarAba = function(aba) {
        if (bloquearSeFechada()) return;
        return orig2.apply(this, arguments);
      };
      window.vitrineMostrarAba.__fechadaGuard = true;
    }
  };
  tryPatch();
  setTimeout(tryPatch, 500);
  setTimeout(tryPatch, 2000);
})();

