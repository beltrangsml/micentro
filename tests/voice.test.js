const test = require('node:test');
const assert = require('node:assert');
require('../js/voice.js');
const V = globalThis.Voice;
const v = (name, lang = 'es-ES', voiceURI = '') => ({ name, lang, voiceURI, localService: true });

test('elige la voz más natural y descarta las de broma y otros idiomas', () => {
  const voices = [v('Eddy (Español (España))'), v('Mónica'), v('Mónica (Mejorada)', 'es-ES', 'com.apple.voice.enhanced.es-ES.Monica'),
    v('Paulina', 'es-MX'), v('Samantha', 'en-US'), v('Marisol (Premium)', 'es-ES', 'com.apple.voice.premium.es-ES.Marisol')];
  const best = voices.filter(x => V.score(x) >= 0).sort((a, b) => V.score(b) - V.score(a));
  assert.strictEqual(best[0].name, 'Marisol (Premium)');
  assert.strictEqual(best[1].name, 'Mónica (Mejorada)');
  assert.ok(!best.some(x => /Eddy|Samantha/.test(x.name)));
  assert.strictEqual(V.quality(best[1]), 'Mejorada');
  assert.strictEqual(V.label(best[1]), 'Mónica');
});

test('convierte importes, horas y símbolos en texto hablado', () => {
  assert.strictEqual(V.speakable('Te deben <b>105,50 €</b>.'), 'Te deben 105 euros con 50.');
  assert.strictEqual(V.speakable('Saldo 2.340,00 €'), 'Saldo 2340 euros');
  assert.strictEqual(V.speakable('Clase · Pablo a las 19:00'), 'Clase, Pablo a las 19');
  assert.strictEqual(V.speakable('Entrega mañana 23:59'), 'Entrega mañana a las 23 y 59');
  assert.strictEqual(V.speakable('de 9:30 hasta las 11:15'), 'de 9 y media hasta las 11 y 15');
  assert.strictEqual(V.speakable('68 % gastado'), '68 por ciento gastado');
});

test('parte el texto en frases para hacer pausas', () => {
  assert.deepStrictEqual(V.sentences('Hola. Tienes 2 correos: Laura y Secretaría. ¡Ánimo!'), ['Hola.', 'Tienes 2 correos:', 'Laura y Secretaría.', '¡Ánimo!']);
});

test('un punto dentro de un número no corta la frase', () => {
  assert.deepStrictEqual(V.sentences('Clase en el aula 2.14 y luego nada. Fin.'), ['Clase en el aula 2.14 y luego nada.', 'Fin.']);
  assert.deepStrictEqual(V.sentences('¿Vienes? ¡Sí! Mira...'), ['¿Vienes?', '¡Sí!', 'Mira...']);
});
test('la primera frase larga se parte por la coma para empezar antes', () => {
  const c = V.chunks('Hoy tienes clase a las 9 y media, y mañana entregas el trabajo de Marketing con tu grupo.');
  assert.deepStrictEqual(c, ['Hoy tienes clase a las 9 y media,', 'y mañana entregas el trabajo de Marketing con tu grupo.']);
});
