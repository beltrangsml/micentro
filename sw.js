/* MiCentro · funciona sin conexión. Con internet siempre trae la versión más reciente;
   sin internet sirve la copia guardada. */
const V = 'micentro-v23.1';
const FILES = ['./', 'index.html', 'css/app.css', 'js/core.js', 'js/learn.js', 'js/grades.js', 'js/clean.js', 'js/notes.js', 'js/ops.js', 'js/store.js', 'js/ui.js', 'js/fx.js', 'js/fondogl.js', 'js/fondo.js', 'js/sound.js', 'js/fonetica.js', 'js/voice.js', 'js/vox.js', 'js/gestos.js', 'js/cloud.js', 'js/views-main.js', 'js/views-money.js', 'js/views-cal.js', 'js/views-panel.js', 'js/views-chat.js', 'js/views-files.js', 'js/views-grades.js', 'js/views-mail.js', 'js/views-notes.js', 'js/views-app.js', 'js/avisos.js', 'js/app.js', 'manifest.webmanifest', 'icons/grafito-192.png', 'icons/grafito-180.png', 'fotos/grano.png', 'fotos/papel.png', 'voz/motor.js'];
const VOZ = 'micentro-voz-1';   // la voz: la baja la app cuando tú quieres y no se toca al actualizar
const FOTOS = 'micentro-fotos-1';   // las fotos no cambian entre versiones: se bajan una vez y se quedan
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== 'micentro-apuntes' && k !== FOTOS && k !== VOZ).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (/\/fotos\/[\w-]+\.webp$/.test(e.request.url)) return e.respondWith(caches.open(FOTOS).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }))));
  if (/\/voz\/(ort\.\w+|es\.mcv|sonidos\.json)$/.test(e.request.url)) return e.respondWith(caches.open(VOZ).then(c => c.match(e.request.url)).then(hit => hit || fetch(e.request)));
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' })
      .then(r => { if (r.ok) { const copy = r.clone(); caches.open(V).then(c => c.put(e.request, copy)); } return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(hit => hit || caches.match('index.html')))
  );
});

/* avisos: llegan cifrados y se enseñan aunque la app esté cerrada */
const DEST = u => (/^#\/[\w/.-]*$/.test(u || '') ? u : '#/panel');
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch (x) {}
  e.waitUntil((async () => {
    await self.registration.showNotification(String(d.t || 'MiCentro').slice(0, 90), { body: String(d.b || '').slice(0, 200), tag: d.tag || 'mc', icon: 'icons/grafito-192.png', badge: 'icons/grafito-192.png', data: { u: DEST(d.u) } });
    const ws = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    ws.forEach(w => w.postMessage({ mc: 'aviso' }));   // si está abierta, recoge la respuesta en el acto
    if (!ws.some(w => w.visibilityState === 'visible') && self.navigator.setAppBadge) { try { await self.navigator.setAppBadge((await self.registration.getNotifications()).length || 1); } catch (x) {} }
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const u = DEST(e.notification.data && e.notification.data.u);
  e.waitUntil((async () => {
    const w = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true }))[0];
    if (w) { w.postMessage({ mc: 'ir', u }); return w.focus(); }
    return self.clients.openWindow(new URL('./' + u, self.registration.scope).href);
  })());
});
