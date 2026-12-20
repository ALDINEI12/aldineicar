/* ======================================================================
   Inicialização — Conexão Mercado Pago da oficina (OAuth)
   (instruções executadas na ordem original do script)
   ====================================================================== */

(function() {
  function run() { processarRetornoMpOAuth(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
})();

(function() {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.addEventListener('message', function(ev) {
    try {
      if (!ev.data || ev.data.type !== 'ALARME_AGENDA_CLICK') return;
      if (typeof mostrarAba === 'function') mostrarAba('agenda');
    } catch (e) {}
  });
})();

/* ===== Tema claro / escuro ===== */
var TEMA_KEY = 'aldineicar_tema';

