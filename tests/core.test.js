// node --test app/tests
const test = require('node:test');
const assert = require('node:assert');
require('../js/core.js');
const C = globalThis.Core;
const NOW = new Date(2026, 11, 20, 10, 0); // domingo 20 dic 2026
const P = t => C.parseEvent(t, NOW);
const ymd = iso => { const d = new Date(iso); return [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes()]; };

test('dinero', () => {
  assert.equal(C.money(2340.55), '2.340,55 €');
  assert.equal(C.money(-12.2), '−12,20 €');
  assert.equal(C.money(900, { sign: true }), '+900,00 €');
  assert.equal(C.money(1234567, { cents: false }), '1.234.567 €');
  assert.equal(C.parseMoney('1.250,50 €'), 1250.5);
  assert.equal(C.parseMoney('15,5'), 15.5);
  assert.equal(C.parseMoney('20'), 20);
  assert.ok(isNaN(C.parseMoney('abc')));
});

test('próximo cobro', () => {
  assert.deepEqual(ymd(C.nextCharge(21, NOW)).slice(0, 3), [2026, 12, 21]);
  assert.deepEqual(ymd(C.nextCharge(5, NOW)).slice(0, 3), [2027, 1, 5]);
  assert.deepEqual(ymd(C.nextCharge(20, NOW)).slice(0, 3), [2026, 12, 20]);
  assert.deepEqual(ymd(C.nextCharge(31, new Date(2027, 1, 10))).slice(0, 3), [2027, 2, 28]);
});

test('frase del ejemplo', () => {
  const e = P('Apunta que el examen de Marketing es el 18 a las 9, en el aula 1.05');
  assert.equal(e.type, 'exam');
  assert.equal(e.title, 'Examen de Marketing');
  assert.deepEqual(ymd(e.date), [2027, 1, 18, 9, 0]);
  assert.equal(e.place, 'Aula 1.05');
  assert.ok(e.ok);
});

test('fechas relativas y horas', () => {
  assert.deepEqual(ymd(P('mañana a las 5 de la tarde cena con Laura').date), [2026, 12, 21, 17, 0]);
  assert.equal(P('mañana a las 5 de la tarde cena con Laura').type, 'personal');
  assert.deepEqual(ymd(P('entrega de estadística el viernes a las 23:59').date), [2026, 12, 25, 23, 59]);
  assert.equal(P('entrega de estadística el viernes a las 23:59').title, 'Entrega de Estadística');
  assert.deepEqual(ymd(P('tutoría el 14 de enero a las 12 y media').date), [2027, 1, 14, 12, 30]);
  assert.deepEqual(ymd(P('pasado mañana a las diez presentación de economía').date), [2026, 12, 22, 10, 0]);
  assert.equal(P('pasado mañana a las diez presentación de economía').title, 'Presentación de Economía');
  assert.deepEqual(ymd(P('examen final de derecho el 30').date).slice(0, 3), [2026, 12, 30]);
  assert.deepEqual(ymd(P('dentista en 3 dias').date).slice(0, 3), [2026, 12, 23]);
});

test('sin fecha no se da por bueno', () => {
  assert.equal(P('examen de marketing').ok, false);
});

test('previsión del mes', () => {
  const m = { balance: 1000, subs: [{ day: 25, amount: 10 }, { day: 3, amount: 5 }],
    future: [{ date: new Date(2026, 11, 28).toISOString(), amount: 100 }, { date: new Date(2027, 0, 5).toISOString(), amount: 50 }],
    owed: [{ rate: 15, classes: [{ hours: 1, paid: false }, { hours: 1.5, paid: false }, { hours: 1, paid: true }] }] };
  const f = C.monthForecast(m, NOW);
  assert.equal(f.subs, 10); assert.equal(f.fut, 100); assert.equal(f.owed, 37.5);
  assert.equal(f.end, 890); assert.equal(f.withOwed, 927.5);
});

test('tidy: nombres de asignatura limpios', () => {
  assert.strictEqual(Core.tidy('Geopolítica I(Ir1 Inglés)'), 'Geopolítica I');
  assert.strictEqual(Core.tidy('Lenguaje Para Las Relaciones Internacionales Ii(Dr1 Árabe)'), 'Lenguaje para las Relaciones Internacionales II');
  assert.strictEqual(Core.tidy('Negociación Comercial Internacional Y Resolución De Conflictos(Ir1 Inglés)'), 'Negociación Comercial Internacional y Resolución de Conflictos');
  assert.strictEqual(Core.tidy('Marketing'), 'Marketing');
});
test('dinero: al cambiar de mes los límites vuelven a cero y el histórico va por días', () => {
  const m = { balance: 100, updated: 'x', history: [], budgets: [{ id: 'ocio', spent: 40 }], spent: 40, income: 0,
    movements: [{ cat: 'ocio', amount: -5, date: '2027-01-02T10:00:00' }, { cat: 'ocio', amount: -40, date: '2026-12-20T10:00:00' }] };
  Core.rollMoney(m, new Date(2026, 11, 30, 9)); assert.strictEqual(m.budgets[0].spent, 40); assert.deepStrictEqual(m.history, [100]);
  m.balance = 80; assert.ok(Core.rollMoney(m, new Date(2026, 11, 30, 20))); assert.deepStrictEqual(m.history, [80]);
  Core.rollMoney(m, new Date(2027, 0, 2, 12)); assert.strictEqual(m.budgets[0].spent, 5); assert.strictEqual(m.spent, 5);
  assert.deepStrictEqual(m.history, [80, 80, 80, 80]); assert.strictEqual(Core.rollMoney(m, new Date(2027, 0, 2, 13)), false);
});
test('calm: títulos en mayúsculas se leen normales', () => {
  assert.strictEqual(Core.calm('TEMA 6.- ÉTICA EN LOS NEGOCIOS'), 'Tema 6.- Ética en los negocios');
  assert.strictEqual(Core.calm('TEMA 3.- TODO ES MENTIRA, ¿VERDAD?'), 'Tema 3.- Todo es mentira, ¿verdad?');
  assert.strictEqual(Core.calm('POVERTY'), 'POVERTY');
  assert.strictEqual(Core.calm('Week 3 - ITN'), 'Week 3 - ITN');
});
