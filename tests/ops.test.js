const test = require('node:test'), assert = require('node:assert');
require('../js/core.js'); require('../js/learn.js'); require('../js/notes.js'); require('../js/ops.js');
const { Ops, Core } = globalThis;
const soon = (d, h = 10) => { const x = new Date(); x.setDate(x.getDate() + d); x.setHours(h, 0, 0, 0); return x.toISOString(); };
const base = () => ({
  subjects: [{ id: '71', name: 'Ética' }], materials: [{ id: 'f1' }, { id: 'f2' }], detected: [], notes: [{ id: 'n1', subject: '71', title: 'CD', temas: [{ id: 't1', n: 1, title: 'T', subs: [{ id: 's1', n: '1.1', title: 'A' }] }] }],
  events: [{ id: 'e1', title: 'Cena', type: 'personal', start: soon(2, 20), end: soon(2, 22), source: 'manual' }, { id: 'g1', title: 'Clase', start: soon(1), source: 'gcal' }],
  tasks: [{ id: 'c1', title: 'Ensayo', status: 'review', result: { grade: 8, file: { name: 'a.docx' } } }, { id: 'mia-1', mine: true, title: 'Leer', status: 'todo', due: soon(3) }],
  grades: [{ id: '71', items: [{ id: 'a1', name: 'Caso 1', grade: 7, part: 'ca' }], parts: [{ id: 'ca', name: 'Casos', weight: 40 }, { id: 'ex', name: 'Examen', weight: 60 }] }],
  money: { balance: 100, income: 0, spent: 20, movements: [{ id: 'm1', name: 'Cine', cat: 'ocio', amount: -20, date: new Date().toISOString() }], budgets: [{ id: 'comida', name: 'Comida', limit: 200, spent: 0 }, { id: 'ocio', name: 'Ocio', limit: 50, spent: 20 }, { id: 'transporte', name: 'Transporte', limit: 50, spent: 0 }, { id: 'otros', name: 'Otros', limit: 50, spent: 0 }], subs: [{ id: 's1', name: 'Claude', amount: 18, day: 3 }], future: [], owed: [{ id: 'o1', student: 'Lucía', rate: 15, classes: [{ id: 'k1', hours: 2, paid: false, date: soon(-1) }] }] },
});
/* aplicar y deshacer deja todo exactamente igual */
const back = (ops, confirmed) => { const s = base(), was = JSON.stringify(s), r = Ops.apply(s, ops, confirmed); assert.deepStrictEqual(r.skip, [], JSON.stringify(ops)); assert.notStrictEqual(JSON.stringify(s), was); Ops.undo(s, JSON.parse(JSON.stringify(r.undo))); const n = JSON.parse(was), g = JSON.parse(JSON.stringify(s)); for (const k of ['ui', 'gradeEdit', 'memory']) if (!(k in n)) delete g[k]; assert.deepStrictEqual(g, n, JSON.stringify(ops)); return r; };

test('cada cambio se puede deshacer y deja los datos como estaban', () => {
  for (const o of [{ op: 'evento.crear', title: 'Dentista', start: soon(4) }, { op: 'evento.cambiar', id: 'e1', start: soon(3, 21) }, { op: 'tarea.crear', title: 'Resumen', due: soon(5), subject: '71' }, { op: 'tarea.cambiar', id: 'mia-1', title: 'Leer cap. 2' }, { op: 'tarea.hecha', id: 'c1' },
    { op: 'movimiento.crear', name: 'Taxi', amount: -12.5, cat: 'transporte' }, { op: 'movimiento.crear', name: 'Bizum', amount: 30 }, { op: 'movimiento.cambiar', id: 'm1', cat: 'comida', amount: -25 }, { op: 'saldo.poner', balance: 512.3 }, { op: 'limite.poner', cat: 'ocio', limit: 80 },
    { op: 'suscripcion.crear', name: 'Spotify', amount: 6.49, day: 12 }, { op: 'suscripcion.cambiar', id: 's1', amount: 20 }, { op: 'futuro.crear', name: 'Viaje', amount: 90, date: soon(20) }, { op: 'alumno.crear', name: 'Pablo', rate: 18 }, { op: 'clase.crear', alumno: 'lucia', hours: 1.5 }, { op: 'clase.cobrar', alumno: 'Lucía' },
    { op: 'nota.poner', curso: '71', prueba: 'p:ex', nota: 8 }, { op: 'app.pestanas', orden: ['dinero'] }, { op: 'app.inicio', orden: ['dinero'], ocultar: ['archivos'] }, { op: 'app.color', color: 'noche' }, { op: 'app.arranque', pestana: 'uni' }]) back([o]);
  for (const o of [{ op: 'evento.borrar', id: 'e1' }, { op: 'tarea.borrar', id: 'mia-1' }, { op: 'movimiento.borrar', id: 'm1' }, { op: 'suscripcion.borrar', id: 's1' }, { op: 'alumno.borrar', id: 'o1' }]) back([o], true);
  back([{ op: 'movimiento.crear', name: 'A', amount: -5, cat: 'comida' }, { op: 'movimiento.cambiar', id: 'm1', amount: -30 }, { op: 'limite.poner', cat: 'comida', limit: 90 }]);
});
test('un gasto toca saldo, límite y total del mes', () => {
  const s = base(); Ops.apply(s, [{ op: 'movimiento.crear', name: 'Cena', amount: -12.5, cat: 'ocio' }]);
  assert.strictEqual(s.money.balance, 87.5); assert.strictEqual(s.money.budgets[1].spent, 32.5); assert.strictEqual(s.money.spent, 32.5); assert.strictEqual(s.money.movements[0].name, 'Cena');
});
test('cobrar una clase suma el saldo una sola vez', () => {
  const s = base(); Ops.apply(s, [{ op: 'clase.cobrar', alumno: 'lucia' }]); assert.strictEqual(s.money.balance, 130); assert.strictEqual(Core.owedTotal(s.money.owed[0]), 0);
  assert.match(Ops.apply(s, [{ op: 'clase.cobrar', alumno: 'lucia' }]).skip[0], /no te debe nada/);
});
test('lo que borra espera a tu confirmación', () => {
  const s = base(), r = Ops.apply(s, [{ op: 'movimiento.borrar', id: 'm1' }, { op: 'evento.borrar', id: 'e1' }]);
  assert.strictEqual(r.done.length, 0); assert.deepStrictEqual(r.ask.map(a => a.text), ['Cine', 'Cena']); assert.strictEqual(s.money.movements.length, 1); assert.strictEqual(s.events.length, 2);
});
test('no toca lo que viene de Google Calendar o Canvas, ni acepta lo que no conoce', () => {
  const s = base(), was = JSON.stringify(s), r = Ops.apply(s, [{ op: 'evento.cambiar', id: 'g1', title: 'X' }, { op: 'evento.borrar', id: 'g1' }, { op: 'tarea.cambiar', id: 'c1', title: 'X' }, { op: 'mail.send', to: 'a@b.c' }, { op: 'constructor' }, { op: '__proto__' }, { op: 'cloud.token', v: 'x' }, { op: 'movimiento.crear', name: 'x', amount: 'mil' }, { op: 'evento.crear', title: 'x', start: 'ayer' }, { op: 'nota.poner', curso: '71', prueba: 'a1', nota: 12 }, null, 'x']);
  assert.strictEqual(r.skip.length, 10); assert.strictEqual(r.done.length + r.ask.length + r.run.length, 0); assert.strictEqual(JSON.stringify(s), was);
});
test('los trabajos largos se devuelven para lanzarlos', () => {
  const r = Ops.apply(base(), [{ op: 'trabajo.mejorar', tarea: 'c1', instrucciones: 'más corto' }, { op: 'apuntes.crear', curso: '71', materiales: ['f1', 'noexiste'], instrucciones: 'tema 3' }, { op: 'apuntes.cambiar', apuntes: 'n1', parte: 's1', instrucciones: 'más ejemplos' }, { op: 'app.cambiar', pedido: 'un botón' }]);
  assert.deepStrictEqual(r.run.map(x => x.kind), ['mejorar', 'apuntes', 'parte', 'app']); assert.deepStrictEqual(r.run[1].materials, ['f1']); assert.strictEqual(r.run[2].part, 's1');
});
test('el resumen para la nube no lleva el token y cabe en un encargo', () => {
  const s = base(); s.cloud = { token: 'SECRETO' }; for (let i = 0; i < 400; i++) s.events.push({ id: 'x' + i, title: 'Evento largo número ' + i, start: soon(3), source: 'gcal', place: 'Un sitio cualquiera de la ciudad' });
  const t = JSON.stringify(Ops.context(s)); assert.ok(t.length <= 42000); assert.ok(!t.includes('SECRETO')); assert.ok(t.includes('"m1"'));
});
test('las paletas nuevas se piden por su nombre o por su ambiente', () => {
  const run = c => { const s = { ui: {} }; const r = Ops.apply(s, [{ op: 'app.color', color: c }]); return [s.ui.color, r.skip.length]; };
  for (const [c, k] of [['invernal', 'invierno'], ['Volcánica', 'volcan'], ['otoñal', 'volcan'], ['cálida', 'atardecer'], ['Atardecer', 'atardecer'], ['noche', 'noche'], ['Icono', 'grafito'], ['dorado', 'grafito']]) assert.deepStrictEqual(run(c), [k, 0]);
});
