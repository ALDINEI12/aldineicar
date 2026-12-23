/* ALDINEICAR Service Worker — cache estático + rede para API */
/* Estes dois valores são preenchidos pelo build (build.mjs): o nome do cache muda
   sozinho a cada versão nova dos arquivos, então ninguém fica preso em versão antiga. */
const CACHE_NAME = 'aldineicar-8bb97e7d';
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./estilo.7d101171.css",
  "./tema.5563c07e.css",
  "./visual.aa53cfce.css",
  "./app.fb2bb7f9.js",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(ASSETS).catch(function (err) {
        console.warn('[SW] cache.addAll parcial:', err);
        // tenta um a um para não falhar o install inteiro
        return Promise.all(
          ASSETS.map(function (url) {
            return cache.add(url).catch(function (e) {
              console.warn('[SW] falhou', url, e);
            });
          })
        );
      });
    }).then(function () {
      return self.skipWaiting().then(function() {
        return self.clients.matchAll({ type: 'window' }).then(function(clients) {
          clients.forEach(function(c) { try { c.postMessage({ type: 'SW_UPDATED' }); } catch (e) {} });
        });
      });
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (key) {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

function isApiOuCdn(url) {
  try {
    var u = new URL(url);
    // Supabase, CDNs, Mercado Pago, APIs externas → sempre rede
    if (u.hostname.indexOf('supabase') >= 0) return true;
    if (u.hostname.indexOf('cdn.jsdelivr') >= 0) return true;
    if (u.hostname.indexOf('cdnjs') >= 0) return true;
    if (u.hostname.indexOf('mercadopago') >= 0) return true;
    if (u.hostname.indexOf('googleapis') >= 0) return true;
    if (u.hostname.indexOf('gstatic') >= 0) return true;
    if (u.hostname.indexOf('qrserver') >= 0) return true;
  } catch (e) {}
  return false;
}

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;

  var url = req.url;

  // APIs / CDNs: só rede (não cacheia dados sensíveis nem libs dinâmicas)
  if (isApiOuCdn(url)) {
    event.respondWith(
      fetch(req).catch(function () {
        return new Response(JSON.stringify({ offline: true }), {
          status: 503,
          headers: { 'Content-Type': 'application/json' }
        });
      })
    );
    return;
  }

  // Navegação (HTML): rede primeiro, fallback cache
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then(function (res) {
          if (res && res.ok) {
            var copy = res.clone();
            caches.open(CACHE_NAME).then(function (cache) {
              cache.put('./index.html', copy);
            });
          }
          return res;
        })
        .catch(function () {
          return caches.match('./index.html').then(function (cached) {
            return cached || caches.match(req);
          });
        })
    );
    return;
  }

  // Estáticos: cache primeiro, atualiza em background
  event.respondWith(
    caches.match(req).then(function (cached) {
      var network = fetch(req)
        .then(function (res) {
          if (res && res.ok) {
            var copy = res.clone();
            caches.open(CACHE_NAME).then(function (cache) {
              cache.put(req, copy);
            });
          }
          return res;
        })
        .catch(function () {
          return cached;
        });
      return cached || network;
    })
  );
});


self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var url = './index.html';
  try {
    if (event.notification && event.notification.data && event.notification.data.url) {
      url = event.notification.data.url;
    }
  } catch (e) {}
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clientList) {
      for (var i = 0; i < clientList.length; i++) {
        var c = clientList[i];
        if (c.url && 'focus' in c) {
          c.postMessage({ type: 'ALARME_AGENDA_CLICK', data: (event.notification && event.notification.data) || {} });
          return c.focus();
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(url);
    })
  );
});
