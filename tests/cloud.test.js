const test = require('node:test');
const assert = require('node:assert');
require('../js/learn.js');
require('../js/cloud.js');
const { merge } = globalThis.Cloud;
const L = globalThis.Learn;

const base = () => ({
  mail: { unread: 1, urgent: [], fyi: [], ignorable: 0 },
  subjects: [], messages: [], cards: [{ q: 'A' }], detected: [],
  events: [{ id: 'm1', title: 'Clase con Pablo', source: 'manual', start: '2026-12-21T18:00:00Z' }, { id: 'c-old', title: 'Vieja', source: 'canvas', start: '2026-12-01T10:00:00Z' }],
  tasks: [{ id: 'c1', title: 'Plan', status: 'review', result: { grade: 8 } }, { id: 'c9', title: 'Entregada', status: 'sent' }],
  materials: [{ id: 'f1', title: 'Tema 1', notes: true, notesPath: 'apuntes/f1.html' }],
});

test('agenda: sustituye solo los eventos de la misma fuente y respeta los manuales', () => {
  const s = merge(base(), { events: [{ id: 'c-new', title: 'Entrega', source: 'canvas', start: '2026-12-22T10:00:00Z' }] });
  assert.deepStrictEqual(s.events.map(e => e.id).sort(), ['c-new', 'm1']);
});

test('uni: actualiza tareas sin perder la que ya estaba hecha ni las entregadas', () => {
  const s = merge(base(), { tasks: [{ id: 'c1', title: 'Plan', status: 'todo', due: 'x' }, { id: 'c2', title: 'Nueva', status: 'todo' }] });
  const c1 = s.tasks.find(t => t.id === 'c1');
  assert.strictEqual(c1.status, 'review');
  assert.strictEqual(c1.result.grade, 8);
  assert.ok(s.tasks.find(t => t.id === 'c2'));
  assert.ok(s.tasks.find(t => t.id === 'c9' && t.status === 'sent'));
});

test('tarea: un cambio puntual solo toca esa tarea', () => {
  const s = merge(base(), { tasks: [{ id: 'c1', status: 'review', result: { grade: 9.1 } }] });
  assert.strictEqual(s.tasks.length, 2);
  assert.strictEqual(s.tasks.find(t => t.id === 'c1').result.grade, 9.1);
  assert.strictEqual(s.tasks.find(t => t.id === 'c1').title, 'Plan');
});

test('apuntes y tarjetas: marca el material y no duplica tarjetas', () => {
  const s = merge(base(), { materials: [{ id: 'f1', notes: true, notesPath: 'apuntes/f1.html' }], cards: [{ q: 'A' }, { q: 'B' }] });
  assert.strictEqual(s.materials[0].title, 'Tema 1');
  assert.deepStrictEqual(s.cards.map(c => c.q), ['A', 'B']);
});

test('correo: reemplaza la bandeja, aplica lo aprendido y no repite avisos', () => {
  const s = base();
  L.notImportant(s, { from: 'Boletín' });
  merge(s, { mail: { unread: 5, urgent: [{ id: 't1', from: 'Boletín', draft: 'x' }, { id: 't2', from: 'Laura', draft: 'Hola:\n\nVale.\n\nUn saludo' }] },
             detected: [{ id: 'd1', title: 'Tutoría', start: 's' }] }, L);
  assert.deepStrictEqual(s.mail.urgent.map(x => x.id), ['t2']);
  assert.strictEqual(s.mail.ignorable, 1);
  merge(s, { detected: [{ id: 'd1', title: 'Tutoría', start: 's' }] }, L);
  assert.strictEqual(s.detected.length, 1);
});

test('encargos: un doble toque manda un solo encargo', async () => {
  const st = { demo: false, cloud: { repo: 'yo/buzon', token: 't' }, pending: [], memory: {} };
  globalThis.Store = { get s() { return st; }, update(f) { f(st); }, save() {} };
  let posts = 0;
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (u, o) => { if (o && o.method === 'POST') { posts++; await new Promise(r => setTimeout(r, 20)); return new Response(JSON.stringify({ number: posts }), { status: 201 }); } return new Response('{}', { status: 404 }); };
  try {
    const [a, b] = await Promise.all([Cloud.request('correo', { label: '' }), Cloud.request('correo', { label: '' })]);
    const c = await Cloud.request('correo', { label: '' });
    assert.strictEqual(posts, 1); assert.strictEqual(a, b); assert.strictEqual(a, c);
    await Cloud.request('uni', { label: '' });
    assert.strictEqual(posts, 2);
  } finally { globalThis.fetch = realFetch; delete globalThis.Store; }
});

test('uni: si Canvas ya no tiene tareas pendientes, no quedan viejas en la lista', () => {
  const s = base(); s.tasks.push({ id: 'c5', title: 'Vieja sin hacer', status: 'todo' });
  merge(s, { tasks: [] }, L);
  assert.deepStrictEqual(s.tasks.map(t => [t.id, t.status]), [['c1', 'sent'], ['c9', 'sent']]);
});
test('uni: una lista de archivos nueva conserva los apuntes y no se vacía por error', () => {
  const s = base(); merge(s, { materials: [{ id: 'f1', title: 'Tema 1', path: 'materiales/f1.pdf' }, { id: 'f2', title: 'Tema 2' }] }, L);
  assert.strictEqual(s.materials[0].notes, true); assert.strictEqual(s.materials.length, 2);
  merge(s, { materials: [] }, L); assert.strictEqual(s.materials.length, 2);
});
