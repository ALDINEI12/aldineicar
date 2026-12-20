/* ======================================================================
   Inicialização — Painel administrativo
   (instruções executadas na ordem original do script)
   ====================================================================== */

// reforça ativarMenuAdminSePermitido
(function() {
  var orig = window.ativarMenuAdminSePermitido;
  window.ativarMenuAdminSePermitido = function(email) {
    if (typeof orig === 'function') orig(email);
    var ok = !!window.__isAdmin;
    if (!ok && typeof isEmailAdmin === 'function') ok = isEmailAdmin(email);
    if (!ok && email) ok = String(email).toLowerCase() === 'nbdynei707@gmail.com';
    window.__isAdmin = !!ok;
    if (typeof aplicarMenuSomenteAdmin === 'function') aplicarMenuSomenteAdmin(!!ok);
  };
})();

