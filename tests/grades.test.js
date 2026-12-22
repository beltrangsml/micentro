const test = require('node:test');
const assert = require('node:assert');
require('../js/grades.js');
require('../js/cloud.js');
const { build, stats, need, overall, mergeGrades, parse, show } = globalThis.Grades;

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`);
const g = () => ({ id: '1', parts: [{ id: 'ex', name: 'Examen', weight: 60, min: 5 }, { id: 'tr', name: 'Trabajos', weight: 30, count: 3 }, { id: 'pa', name: 'Participación', weight: 10 }],
  items: [{ id: 'a1', name: 'T1', grade: 8, part: 'tr' }, { id: 'a2', name: 'T2', grade: 6, part: 'tr' }, { id: 'a9', name: 'Prueba', grade: 10, part: '' }] });

test('media actual: solo cuenta lo que tiene nota y con su peso', () => {
  const s = stats(build(g()));
  near(s.avg, 7); near(s.done, 20); near(s.pend, 80); near(s.sure, 1.4); near(s.max, 9.4);
});
test('lo que no pertenece a ningún apartado no cuenta, pero se enseña', () => {
  assert.deepStrictEqual(build(g()).loose.map(i => i.id), ['a9']);
});
test('nota necesaria: sale justo el objetivo y se redondea hacia arriba', () => {
  const n = need(build(g()), 7); assert.strictEqual(n.state, 'need'); near(n.need, 7);
  const m = need(build(g()), 5); assert.strictEqual(m.need, 4.5);       // (5-1,4)/0,8 = 4,5
  assert.strictEqual(need(build(g()), 6.2).need, 6);
  assert.strictEqual(need(build(g()), 6.21).need, 6.1);                 // 6,0125 -> 6,1
});
test('comprobación inversa: sacando lo que dice, se llega al objetivo', () => {
  for (const t of [5, 6.5, 8, 9]) {
    const n = need(build(g()), t).need, b = build(g(), { sim: { 'p:ex': n, 'r:tr': n, 'p:pa': n } });
    assert.ok(stats(b).avg >= t - 1e-6, `objetivo ${t} con ${n}: ${stats(b).avg}`);
  }
});
test('objetivo imposible, ya conseguido o curso cerrado', () => {
  assert.strictEqual(need(build(g()), 9.5).state, 'no');
  assert.strictEqual(need(build(g()), 1).state, 'min');                  // la media da, pero falta el 5 del examen
  const free = g(); delete free.parts[0].min; assert.strictEqual(need(build(free), 1).state, 'sure');
  const all = { real: { 'p:ex': 7, 'r:tr': 7, 'p:pa': 7 } };
  assert.strictEqual(need(build(g(), all), 7).state, 'got');
  assert.strictEqual(need(build(g(), all), 8).state, 'closed');
});
test('simular otra nota no toca la real', () => {
  const b = build(g(), { sim: { a1: 2 } });
  near(stats(b, 'val').avg, 4); near(stats(b, 'real').avg, 7); assert.ok(b.simmed);
});
test('mínimos: avisa si suspendes un apartado aunque la media dé', () => {
  const b = build(g(), { real: { 'p:ex': 4.5, 'r:tr': 10, 'p:pa': 10 } });
  assert.ok(stats(b).avg > 5); assert.strictEqual(stats(b).fails[0].id, 'ex');
  assert.deepStrictEqual(stats(build(g())).mins.map(m => [m.id, m.need]), [['ex', 5]]);
});
test('puedes cambiar los porcentajes y mover una prueba de apartado', () => {
  const b = build(g(), { parts: [{ id: 'ex', name: 'Examen', weight: 50 }, { id: 'tr', name: 'Trabajos', weight: 50 }], map: { a9: 'tr' } });
  near(b.total, 100); near(stats(b).avg, 8); near(stats(b).done, 50);
});
test('si los pesos no suman 100, se reparte sobre lo que hay', () => {
  const b = build({ parts: [{ id: 'x', weight: 40 }, { id: 'y', weight: 40 }], items: [] }, { real: { 'p:x': 6 } });
  near(stats(b).done, 50); assert.strictEqual(need(b, 7).need, 8);
});
test('sin porcentajes ni notas no revienta', () => {
  const b = build({ parts: [], items: [] }); assert.strictEqual(stats(b).avg, null); assert.strictEqual(need(b, 5).state, 'closed');
});
test('un cero es una nota, no un hueco', () => {
  near(stats(build(g(), { real: { 'p:pa': 0 } })).avg, 140 / 30);
});
test('media global por créditos solo si se saben todos', () => {
  const x = v => build({ parts: [{ id: 'x', weight: 100 }], items: [] }, { real: { 'p:x': v } });
  near(overall([{ ects: 6, b: x(8) }, { ects: 3, b: x(5) }]).avg, 7);
  near(overall([{ ects: 6, b: x(8) }, { b: x(5) }]).avg, 6.5);
  assert.strictEqual(overall([]), null);
});
test('la nube: avisa de notas nuevas y no borra nada si Canvas viene vacío', () => {
  const o = [g(), { id: '2', parts: [], items: [] }], n = g(); n.items[1].grade = 9; n.items.push({ id: 'a3', name: 'T3', grade: null, part: 'tr' });
  const r = mergeGrades(o, [n]);
  assert.deepStrictEqual(r.news.map(x => x.id), ['a2']); assert.strictEqual(r.grades.length, 2);
  const k = mergeGrades(o, [{ id: '1', parts: [], items: [] }]).grades[0];
  assert.strictEqual(k.items.length, 3); assert.strictEqual(k.parts.length, 3);
});
test('Cloud.merge guarda las notas sin tocar lo que tú has cambiado', () => {
  const s = { subjects: [], tasks: [], materials: [], events: [], detected: [], cards: [], gradeEdit: { 1: { real: { 'p:ex': 7 } } } };
  Cloud.merge(s, { grades: [g()] });
  assert.strictEqual(s.grades.length, 1); assert.strictEqual(s.gradeEdit[1].real['p:ex'], 7); assert.deepStrictEqual(s.gradeNews || [], []);
});
test('se leen y escriben con coma', () => {
  assert.strictEqual(parse('7,25'), 7.25); assert.ok(isNaN(parse(''))); assert.strictEqual(show(7.25), '7,3'); assert.strictEqual(show(8), '8'); assert.strictEqual(show(null), '–');
});
test('dentro de un apartado pesa según los puntos, igual que Canvas', () => {
  const x = { parts: [{ id: 'a', weight: 40 }, { id: 'b', weight: 60 }], items: [{ id: '1', grade: 10, points: 10, part: 'a' }, { id: '2', grade: 0, points: 20, part: 'a' }, { id: '3', grade: 9, points: 10, part: 'b' }] };
  near(stats(build(x)).avg, (40 * 10 / 3 + 60 * 9) / 100);
  const b = build(x, { extra: { b: 1 } }); near(stats(b).done, 70); assert.strictEqual(b.parts[1].leaves[1].name, 'La que falta');
});
test('el mínimo manda: ni «asegurado» ni una nota por debajo de lo que exige la guía', () => {
  const b = build(g(), { real: { 'r:tr': 10, 'p:pa': 10 } }), n = need(b, 5);
  assert.strictEqual(n.state, 'min'); assert.strictEqual(n.need, 5);          // de media bastaría con menos
  const x = { parts: [{ id: 'a', weight: 80 }, { id: 'b', weight: 20, min: 5 }], items: [] };
  assert.strictEqual(need(build(x, { real: { 'p:a': 9 } }), 5).state, 'min');
  assert.strictEqual(need(build(x, { real: { 'p:a': 9, 'p:b': 3 } }), 5).state, 'fail');
});
