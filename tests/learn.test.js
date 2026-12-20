const test = require('node:test');
const assert = require('node:assert');
require('../js/learn.js');
const L = globalThis.Learn;
const fresh = () => ({ mail: { urgent: [], ignorable: 0 }, detected: [] });

test('aprende la despedida y el saludo tras verlos dos veces', () => {
  const s = fresh(), m = { from: 'Laura Pérez' };
  const before = '¡Hola, Laura!\n\nSí, cuenta conmigo.\n\nUn abrazo';
  const after = 'Hola Laura,\n\nSí, cuenta conmigo.\n\nAbrazo, Beltrán';
  assert.deepStrictEqual(L.draftSent(s, m, before, after), []);
  const learned = L.draftSent(s, { from: 'Marta' }, before.replace('Laura', 'Marta'), after.replace('Laura', 'Marta'));
  assert.ok(learned.some(x => x.includes('Abrazo, Beltrán')));
  const styled = L.styleDraft(s, '¡Hola, Pedro!\n\nVale, nos vemos.\n\nUn saludo');
  assert.match(styled, /Abrazo, Beltrán$/);
  assert.match(styled, /^Hola Pedro,/);
});

test('no aplica nada con una sola señal', () => {
  const s = fresh();
  L.draftSent(s, { from: 'A' }, 'Hola:\n\nok\n\nUn saludo', 'Hola:\n\nok\n\nChao');
  assert.strictEqual(L.styleDraft(s, 'Hola:\n\nx\n\nUn saludo'), 'Hola:\n\nx\n\nUn saludo');
});

test('remitente silenciado sale de urgentes y el importante va primero', () => {
  const s = fresh();
  s.mail.urgent = [{ id: 1, from: 'Boletín' }, { id: 2, from: 'Secretaría' }, { id: 3, from: 'Laura' }];
  L.notImportant(s, { from: 'Boletín' });
  L.draftSent(s, { from: 'Laura' }, 'a', 'a'); L.draftSent(s, { from: 'Laura' }, 'a', 'a');
  assert.strictEqual(L.triage(s), 1);
  assert.deepStrictEqual(s.mail.urgent.map(x => x.id), [3, 2]);
  assert.strictEqual(s.mail.ignorable, 1);
});

test('prefiere respuestas cortas si recorta de forma constante', () => {
  const s = fresh();
  L.draftSent(s, { from: 'x' }, 'a'.repeat(100), 'a'.repeat(50));
  L.draftSent(s, { from: 'y' }, 'a'.repeat(100), 'a'.repeat(60));
  assert.ok(L.prefersShort(s));
  assert.ok(L.forAgent(s, 'mail').some(r => r.includes('cortas')));
});

test('categoría por comercio, ignorando ruido del extracto', () => {
  const s = fresh();
  L.teachCat(s, 'Mercadona', 'comida');
  assert.strictEqual(L.catFor(s, 'COMPRA EN MERCADONA 2341 MADRID'.toLowerCase().replace('2341 madrid', '')), 'comida');
  assert.strictEqual(L.catFor(s, 'Compra en Mercadona'), 'comida');
  assert.strictEqual(L.catFor(s, 'Zara'), null);
});

test('avisos detectados descartados dos veces dejan de salir', () => {
  const s = fresh();
  s.detected = [{ title: 'Tutoría de TFG' }, { title: 'Examen de Derecho' }];
  L.detected(s, { title: 'Tutoría con Ana' }, false);
  assert.strictEqual(L.cleanDetected(s), 0);
  L.detected(s, { title: 'Tutoría de grupo' }, false);
  assert.strictEqual(L.cleanDetected(s), 1);
  assert.strictEqual(s.detected[0].title, 'Examen de Derecho');
});

test('la nota estimada se calibra con las notas reales', () => {
  const s = fresh();
  L.realGrade(s, 8.4, 7.6); assert.strictEqual(L.adjustGrade(s, 8), 8);
  L.realGrade(s, 8.0, 7.4);
  assert.strictEqual(L.gradeBias(s), -0.7);
  assert.strictEqual(L.adjustGrade(s, 8.1), 7.4);
});

test('reglas manuales, olvido y lo que se manda a la nube', () => {
  const s = fresh();
  const r = L.addRule(s, 'mail', 'Nunca respondas a newsletters');
  L.teachCat(s, 'Cine Yelmo', 'ocio');
  assert.ok(L.forAgent(s, 'mail').includes('Nunca respondas a newsletters'));
  assert.ok(L.forAgent(s, 'money').some(x => x.includes('Ocio')));
  L.forget(s, 'rule:' + r.id); L.forget(s, 'money.cat:' + L.merchantKey('Cine Yelmo'));
  assert.deepStrictEqual(L.rules(s), []);
  assert.strictEqual(L.addRule(s, 'nope', 'x'), null);
});
