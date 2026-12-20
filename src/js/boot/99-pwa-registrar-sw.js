/* PWA — registra o Service Worker (só HTTPS ou localhost).
   Antes era um <script> inline no fim do index.html. */
(function () {
  if (!('serviceWorker' in navigator)) return;
  var isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  var isSecure = location.protocol === 'https:';
  if (!isSecure && !isLocal) return;
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('./sw.js').then(function (reg) {
      console.log('[PWA] SW ativo', reg.scope);
    }).catch(function (err) {
      console.warn('[PWA] SW falhou', err);
    });
  });
})();
