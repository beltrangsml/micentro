/* MiCentro · funciona sin conexión: guarda la app y sirve primero lo guardado */
const V = 'micentro-v7';
const FILES = ['./', 'index.html', 'css/app.css', 'js/core.js', 'js/learn.js', 'js/store.js', 'js/ui.js', 'js/voice.js', 'js/cloud.js', 'js/views-main.js', 'js/views-money.js', 'js/views-cal.js', 'js/views-panel.js', 'js/app.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-180.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request).then(hit => {
    const net = fetch(e.request).then(r => { if (r.ok) caches.open(V).then(c => c.put(e.request, r.clone())); return r; }).catch(() => hit);
    return hit || net;
  }));
});
