const test = require('node:test'), assert = require('node:assert');
require('../js/sound.js');
test('los sonidos son cortos, limpios y no saturan', () => {
  for (const k of Object.keys(Sound.KIT)) {
    const w = Sound.wave(k), max = w.reduce((a, x) => Math.max(a, Math.abs(x)), 0);
    assert.ok(w.every(Number.isFinite), k); assert.ok(max > .05 && max < .7, `${k} volumen ${max}`);
    assert.ok(w.length / 44100 < (['done', 'pay', 'recv', 'oye'].includes(k) ? 1.1 : .5), `${k} dura ${w.length / 44100}`);
    assert.ok(Math.abs(w[0]) < .05 && Math.abs(w[w.length - 1]) < .01, `${k} no empieza ni acaba en seco`);
  }
  assert.strictEqual(Sound.wave('nada'), null);
});
test('sin audio disponible no falla', () => assert.strictEqual(Sound.play('tap'), false));
