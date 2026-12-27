/* MiCentro · funciona sin conexión. Con internet siempre trae la versión más reciente;
   sin internet sirve la copia guardada. */
const V = 'micentro-v20';
const FILES = ['./', 'index.html', 'css/app.css', 'js/core.js', 'js/learn.js', 'js/grades.js', 'js/clean.js', 'js/notes.js', 'js/ops.js', 'js/store.js', 'js/ui.js', 'js/fx.js', 'js/sound.js', 'js/voice.js', 'js/cloud.js', 'js/views-main.js', 'js/views-money.js', 'js/views-cal.js', 'js/views-panel.js', 'js/views-chat.js', 'js/views-files.js', 'js/views-grades.js', 'js/views-mail.js', 'js/views-notes.js', 'js/views-app.js', 'js/app.js', 'manifest.webmanifest', 'icons/cinta-192.png', 'icons/cinta-180.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== 'micentro-apuntes').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' })
      .then(r => { if (r.ok) { const copy = r.clone(); caches.open(V).then(c => c.put(e.request, copy)); } return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(hit => hit || caches.match('index.html')))
  );
});
