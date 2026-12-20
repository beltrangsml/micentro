const test = require('node:test');
const assert = require('node:assert');
require('../js/core.js');
require('../js/widget.js');
const W = globalThis.WidgetData;

const now = new Date('2026-12-20T10:00:00');
const at = (d, h) => { const x = new Date(now); x.setDate(x.getDate() + d); x.setHours(h, 0, 0, 0); return x.toISOString(); };
const state = () => ({
  demo: false,
  mail: { urgent: [{}, {}] },
  tasks: [{ title: 'Plan de segmentación', due: at(1, 23), status: 'todo' }, { title: 'Vieja', due: at(-3, 9), status: 'sent' }],
  events: [{ title: 'Pasado', type: 'class', start: at(-1, 9) }, { title: 'Clase particular · Pablo', type: 'personal', start: at(0, 19) },
           { title: 'Examen de Estadística', type: 'exam', start: at(22, 9) }],
  money: { balance: 2340.55, updated: at(0, 9), budgets: [{ limit: 100, spent: 50 }, { limit: 100, spent: 40 }], subs: [], future: [],
           owed: [{ rate: 15, classes: [{ hours: 2, paid: false }, { hours: 1, paid: true }] }] },
});

test('resumen con lo importante para el widget', () => {
  const d = W.snapshot(state(), now);
  assert.strictEqual(d.mail, 2);
  assert.strictEqual(d.budget, 45);
  assert.strictEqual(d.task.t, 'Plan de segmentación');
  assert.deepStrictEqual(d.exam, { t: 'Estadística', n: 22 });
  assert.strictEqual(d.ev[0].w, '19:00');            // hoy: muestra la hora
  assert.strictEqual(d.ev.length, 2);                 // no incluye eventos pasados
  assert.match(d.bal, /2\.340,55/);
  assert.match(d.owed, /30/);
});

test('sin banco conectado no inventa saldo, y el enlace es local a Scriptable', () => {
  const s = state(); s.money.updated = null;
  assert.strictEqual(W.snapshot(s, now).bal, null);
  const l = W.link(s, now);
  assert.ok(l.startsWith('scriptable:///run/MiCentro?d='));
  assert.ok(l.length < 2000);
  assert.strictEqual(JSON.parse(decodeURIComponent(l.split('?d=')[1])).mail, 2);
});
