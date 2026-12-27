const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
require('../js/core.js'); require('../js/learn.js'); require('../js/notes.js'); require('../js/cloud.js');
const { Notes: N, Core, Cloud } = globalThis;
const note = o => Object.assign({ id: 'a', subject: 7, title: 'T3', path: 'apuntes/a.html', temas: [{ n: 3, title: 'Tres', subs: [{ id: 's3-1', n: '3.1', title: 'Uno', page: 4 }, { id: 's3-2', n: '3.2', title: 'Dos' }] }] }, o);
test('biblioteca: valida, sustituye por id y ordena por tema', () => {
  assert.strictEqual(N.norm(note({ path: '../x.html' })), null); assert.strictEqual(N.norm(note({ path: 'apuntes/../x.html' })), null); assert.strictEqual(N.norm({}), null);
  let l = N.merge([], [note(), note({ id: 'b', temas: [{ n: 1, title: 'Uno', subs: [] }] })]); assert.deepStrictEqual(N.ofSubject(l, '7').map(x => x.id), ['b', 'a']);
  l = N.merge(l, [note({ title: 'Nuevo' })]); assert.strictEqual(l.length, 2); assert.strictEqual(l[0].title, 'Nuevo'); assert.strictEqual(N.merge(l, [note()], true).length, 1);
});
test('progreso: se marca y se lee, también con el formato propio de un kit', () => {
  const n = N.norm(note()); let d = N.setKnown(n, undefined, 's3-1', true); assert.deepStrictEqual([N.progress(n, d).done, N.progress(n, d).pct, N.progress(n, d).next.id], [1, 50, 's3-2']);
  d = N.setKnown(n, d, 's3-1', false); assert.strictEqual(N.progress(n, d).done, 0); assert.strictEqual(N.progress(n, { mc: 'roto{' }).done, 0);
  const k = N.norm(note({ kind: 'kit', track: { store: 'kit_v1', field: 'known', strip: 'c-' }, temas: [{ n: 1, title: 'x', subs: [{ id: 'c-c11' }] }] })), kd = { kit_v1: '{"known":{"c11":true},"qs":{"3":1}}' };
  assert.strictEqual(N.progress(k, kd).done, 1); assert.deepStrictEqual(JSON.parse(N.setKnown(k, kd, 'c-c11', false).kit_v1), { known: {}, qs: { 3: 1 } });
});
test('repaso: lo fallado vuelve enseguida y lo sabido se espacia', () => {
  const t = 1e12, bien = N.rate(null, 2, t); assert.strictEqual(bien.iv, 1); assert.strictEqual(N.rate(bien, 2, t).iv, 2); assert.ok(N.rate(bien, 0, t).due - t === 60000); assert.strictEqual(N.every(null, 3), '4 días'); assert.strictEqual(N.every(null, 0), '1 min');
  const cards = [{ q: 'a', note: 'x' }, { q: 'b', note: 'x' }, { q: 'c', note: 'y' }], st = { a: { due: t + 5 }, c: { due: t - 5 } };
  assert.deepStrictEqual(N.due(cards, st, '', t).map(c => c.q), ['c', 'b']); assert.deepStrictEqual(N.due(cards, st, 'x', t + 9).map(c => c.q), ['a', 'b']);
});
test('el marco de los apuntes no puede salir a internet y no se rompe con el contenido', () => {
  const n = N.norm(note()), h = N.doc(n, '<html><body><p>$& $1</p></body></html>', { mc: '</script><script>alert(1)</script>' }, 's3-2');
  assert.match(h, /default-src 'none'/); assert.doesNotMatch(h, /connect-src|unsafe-eval/); assert.ok(h.includes('<p>$& $1</p>')); assert.ok(!h.includes('</script><script>alert(1)')); assert.match(h, /script-src 'nonce-/);
  const k = N.doc(N.norm(note({ kind: 'kit', css: '.x{color:red}' })), '<!doctype html><html><head><title>K</title></head><body>uno</body></html>', {}, '');
  assert.match(k, /<head><meta http-equiv/); assert.match(k, /<style>\.x\{color:red\}<\/style><\/body>/);
});
test('trabajos: al rehacer uno se guarda la versión anterior; las tareas tuyas no se pierden', () => {
  const s = { tasks: [{ id: 'c1', title: 'E', status: 'working', result: { grade: 7, file: { path: 'entregas/c1.docx' } } }, { id: 'mia-1', mine: true, title: 'M', status: 'todo' }], cards: [], detected: [], events: [] };
  Cloud.merge(s, { tasks: [{ id: 'c1', status: 'review', result: { grade: 8, file: { path: 'entregas/c1-v2.docx' } } }] });
  assert.strictEqual(s.tasks[0].result.grade, 8); assert.strictEqual(s.tasks[0].versions[0].grade, 7);
  Cloud.merge(s, { tasks: [] }); assert.deepStrictEqual(s.tasks.map(t => [t.id, t.status]), [['c1', 'sent'], ['mia-1', 'todo']]);
});
test('cambios de la app: se añaden y se actualizan por id', () => {
  const s = { tasks: [], cards: [], detected: [], events: [] };
  Cloud.merge(s, { app: { id: 'x1', title: 'Botón', state: 'lista' } }); Cloud.merge(s, { app: { id: 'x1', state: 'publicada', version: '19.1' } });
  assert.strictEqual(s.appChanges.length, 1); assert.strictEqual(s.appChanges[0].title, 'Botón'); assert.strictEqual(s.appChanges[0].state, 'publicada');
});
test('previsión día a día: acaba en lo mismo que la previsión del mes', () => {
  const now = new Date(2026, 5, 10, 12), m = { balance: 500, subs: [{ day: 12, amount: 10 }, { day: 3, amount: 99 }], future: [{ date: new Date(2026, 5, 20).toISOString(), amount: 50 }], owed: [] };
  const f = Core.forecastDays(m, now); assert.strictEqual(f.length, 21); assert.strictEqual(f[0], 500); assert.strictEqual(f[2], 490); assert.strictEqual(f[20], Core.monthForecast(m, now).end);
});
test('versión: la app, la copia sin conexión y los archivos coinciden', () => {
  const r = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), sw = r('sw.js'), html = r('index.html');
  assert.strictEqual(/const V = 'micentro-v([\d.]+)'/.exec(sw)[1], Core.VERSION);
  for (const m of html.matchAll(/<script src="([^"]+)"/g)) { assert.ok(sw.includes(`'${m[1]}'`), m[1]); assert.ok(fs.existsSync(path.join(__dirname, '..', m[1])), m[1]); }
});
