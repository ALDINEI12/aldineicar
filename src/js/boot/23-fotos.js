/* ======================================================================
   Inicialização — Fotos: upload, armazenamento e exibição
   (instruções executadas na ordem original do script)
   ====================================================================== */

/**
 * Retry inteligente: 1) tira ?v=  2) re-resolve URL  3) placeholder SVG (nunca Unsplash)
 */
window.__retryFoto = function(img) {
  if (!img) return;
  try {
    var tent = parseInt(img.getAttribute('data-retry') || '0', 10) || 0;
    var original = img.getAttribute('data-src-original') || img.src || '';
    if (!img.getAttribute('data-src-original') && original) {
      img.setAttribute('data-src-original', original);
    }
    if (tent === 0 && original) {
      img.setAttribute('data-retry', '1');
      var limpa = original.split('?')[0];
      // tenta de novo sem querystring
      if (limpa !== img.src) {
        img.src = limpa;
        return;
      }
      var resolvida = resolverUrlFoto(limpa);
      if (resolvida && resolvida !== img.src) {
        img.src = resolvida;
        return;
      }
    }
    if (tent === 1 && original) {
      img.setAttribute('data-retry', '2');
      // última tentativa: path re-encoded
      try {
        var u = new URL(original.split('?')[0]);
        var parts = u.pathname.split('/');
        var idxB = parts.indexOf('fotos-oficina');
        if (idxB >= 0) {
          var base = parts.slice(0, idxB + 1).join('/');
          var rest = parts.slice(idxB + 1).map(function(p) { return encodeURIComponent(decodeURIComponent(p)); }).join('/');
          img.src = u.origin + base + '/' + rest;
          return;
        }
      } catch (e3) {}
    }
    // desiste → placeholder local (não Unsplash)
    img.onerror = null;
    img.removeAttribute('data-retry');
    var dark = (img.className && String(img.className).indexOf('vt-') >= 0) ||
      (img.parentElement && img.parentElement.className && String(img.parentElement.className).indexOf('vt-') >= 0);
    img.src = dark ? IMG_PLACEHOLDER_DARK : IMG_PLACEHOLDER_LOJA;
  } catch (e) {
    try {
      img.onerror = null;
      img.src = IMG_PLACEHOLDER_LOJA;
    } catch (e2) {}
  }
};

/* ===== Vitrine pública via Edge Function (RLS A safe) ===== */
var VITRINE_PUBLICA_URL = 'https://nhqipyzikujszddoxlir.supabase.co/functions/v1/vitrine-publica';

var VITRINE_AGENDAR_URL = 'https://nhqipyzikujszddoxlir.supabase.co/functions/v1/vitrine-agendar';

