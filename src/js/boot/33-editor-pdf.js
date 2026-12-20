/* ======================================================================
   Inicialização — Editor de PDF
   (instruções executadas na ordem original do script)
   ====================================================================== */

peEstilosV2();

document.addEventListener('DOMContentLoaded', peEstilosV2);

/* =====================================================================
   v94 — barra do topo recolhível, agenda no celular, modo escuro, editor de PDF
   ===================================================================== */
(function () {
  try { if (localStorage.getItem('aldineicar_hdr_oculto') === '1') document.documentElement.classList.add('hdr-oculto'); } catch (e) {}
})();

