/* ======================================================================
   Inicialização — PIX (BR Code)
   (instruções executadas na ordem original do script)
   ====================================================================== */

/* ===== Loja: PIX automático via Mercado Pago ===== */
var __lojaPollTimer = null;

var __lojaVendaPendente = null;

(function setupLojaPagoRetorno() {
  function run() {
    if (typeof processarRetornoLojaPago === 'function') processarRetornoLojaPago();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
})();

