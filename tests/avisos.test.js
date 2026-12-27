const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const sw = fs.readFileSync(path.join(__dirname, '../sw.js'), 'utf8');
/* ejecuta el service worker de verdad con un navegador simulado */
function load(windows = []) {
  const on = {}, shown = [], opened = [], self = { addEventListener: (k, f) => (on[k] = f), skipWaiting() {}, registration: { scope: 'https://x.test/micentro/', showNotification: async (t, o) => { shown.push([t, o]); }, getNotifications: async () => shown }, clients: { matchAll: async () => windows, openWindow: async u => { opened.push(u); }, claim() {} }, navigator: {} };
  new Function('self', 'caches', 'location', 'fetch', sw)(self, {}, { origin: 'https://x.test' }, () => {});
  const fire = async (k, e) => { let p; on[k](Object.assign({ waitUntil: x => (p = x) }, e)); await p; };
  return { fire, shown, opened };
}
test('un aviso siempre se enseña, aunque llegue vacío (el iPhone lo exige)', async () => {
  const s = load(); await s.fire('push', { data: { json: () => ({ t: 'Nota nueva: 8,5', b: 'Ensayo', u: '#/notas/1' }) } }); await s.fire('push', { data: null });
  assert.strictEqual(s.shown[0][0], 'Nota nueva: 8,5'); assert.strictEqual(s.shown[0][1].data.u, '#/notas/1'); assert.strictEqual(s.shown[1][0], 'MiCentro');
});
test('al tocarlo abre su sitio, y nunca una dirección de fuera', async () => {
  const n = u => ({ notification: { close() {}, data: { u } } }), s = load();
  await s.fire('notificationclick', n('#/uni')); await s.fire('notificationclick', n('https://malo.example')); await s.fire('notificationclick', n('javascript:alert(1)'));
  assert.deepStrictEqual(s.opened, ['https://x.test/micentro/#/uni', 'https://x.test/micentro/#/panel', 'https://x.test/micentro/#/panel']);
});
test('si la app ya está abierta la reutiliza', async () => {
  const got = [], s = load([{ visibilityState: 'visible', postMessage: m => got.push(m), focus: () => got.push('foco') }]);
  await s.fire('notificationclick', { notification: { close() {}, data: { u: '#/agenda' } } });
  assert.deepStrictEqual(got, [{ mc: 'ir', u: '#/agenda' }, 'foco']); assert.strictEqual(s.opened.length, 0);
});
test('la app no lleva ninguna clave privada', () => { for (const f of ['js/avisos.js', 'sw.js']) assert.ok(!/PRIVATE|"d":/.test(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'))); });
