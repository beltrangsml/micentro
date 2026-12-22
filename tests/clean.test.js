const test = require('node:test'), a = require('node:assert');
require('../js/core.js'); require('../js/learn.js'); require('../js/clean.js'); require('../js/cloud.js');
const K = globalThis.Clean, L = globalThis.Learn, C = globalThis.Cloud;
const prop = () => ({ kept: 4, more: true, groups: [{ key: 'social', items: [{ from: 'Red', email: 'r@x.es', ids: ['aaaaaa3'] }] }, { key: 'promo', items: [{ from: 'Tienda', email: 'T@x.es', subject: 'Oferta', ids: ['aaaaaa1', 'aaaaaa2', 'aaaaaa1'] }, { from: 'Banco', ids: ['aaaaaa4'], ojo: 'Es tu banco' }, { from: 'Vacío', ids: [] }] }] });
const st = () => ({ mail: { urgent: [{ id: 'm1', threadId: 'aaaaaa9' }], fyi: [{ id: 'aaaaaa1' }] }, clean: K.norm(prop()), events: [], detected: [], tasks: [], cards: [], materials: [], memory: {} });
test('norm ordena, quita repetidos y vacíos, y no marca lo delicado', () => {
  const c = K.norm(prop());
  a.deepEqual(c.groups.map(g => g.key), ['promo', 'social']); a.equal(K.count(c), 4); a.deepEqual(K.picked(c), ['aaaaaa1', 'aaaaaa2', 'aaaaaa3']);
  a.equal(K.norm(null), null); a.equal(K.norm({ groups: [{ key: 'x', items: [{ ids: ['a b;c'] }] }] }).groups.length, 0);
});
test('marcar y salvar', () => { const c = K.norm(prop()); K.toggle(c, 'aaaaaa3'); a.deepEqual(K.picked(c), ['aaaaaa1', 'aaaaaa2']); K.toggleGroup(c, 'promo'); a.deepEqual(K.picked(c), []); K.toggleGroup(c, 'promo'); a.equal(K.picked(c).length, 3); });
test('nunca más de 100 a la vez', () => { const c = K.norm({ groups: [{ key: 'promo', items: [{ from: 'x', ids: Array.from({ length: 140 }, (_, i) => 'idididi' + i) }] }] }); a.equal(K.picked(c).length, 100); const s = st(); s.clean = c; K.take(s, K.picked(c), 'j'); a.equal(K.count(s.clean), 40); });
test('papelera: sale de la vista, y si falla vuelve', () => {
  const s = st(); K.take(s, ['aaaaaa1', 'aaaaaa2'], 'job1'); a.equal(K.count(s.clean), 2); a.equal(s.mail.fyi.length, 0); a.equal(s.trash[0].state, 'wait');
  const e = K.result(s, 'job1', { ok: false }); a.equal(e.state, 'fail'); a.equal(K.count(s.clean), 4); a.equal(s.mail.fyi.length, 1);
});
test('fallo parcial y deshacer', () => {
  const s = st(); K.take(s, ['aaaaaa1', 'aaaaaa2', 'aaaaaa9'], 'j'); a.equal(s.mail.urgent.length, 0);
  let e = K.result(s, 'j', { ok: true, patch: { trashed: ['aaaaaa1', 'aaaaaa9'], failed: ['aaaaaa2'] } }); a.equal(e.n, 2); a.equal(e.failed, 1); a.ok(K.picked(s.clean).includes('aaaaaa2'));
  e.undo = 'u'; e = K.result(s, 'u', { ok: true, patch: { untrashed: ['aaaaaa1', 'aaaaaa9'], failed: [] } }); a.equal(e.state, 'back'); a.equal(s.mail.urgent.length, 1); a.ok(!K.picked(s.clean).includes('aaaaaa1'));
});
test('deshacer que falla deja la opción de repetir', () => { const s = st(); K.take(s, ['aaaaaa1'], 'j'); K.result(s, 'j', { ok: true, patch: { trashed: ['aaaaaa1'] } }); s.trash[0].undo = 'u'; const e = K.result(s, 'u', null); a.equal(e.state, 'ok'); a.equal(e.undo, undefined); a.deepEqual(e.ids, ['aaaaaa1']); });
test('direcciones', () => { a.deepEqual(K.addresses('Ana <ana@x.es>; b@y.com, ').list, ['ana@x.es', 'b@y.com']); a.deepEqual(K.addresses('ana, c@d').bad, ['ana', 'c@d']); a.equal(K.addresses('a@b.es').bad.length, 0); });
test('la nube fusiona la propuesta y lo salvado llega al agente', () => {
  const s = st(); C.merge(s, { clean: prop() }, L); a.equal(K.count(s.clean), 4);
  L.keepSender(s, { email: 'T@x.es', from: 'Tienda' }); a.deepEqual(L.forAgent(s, 'clean'), ['No borres nada de Tienda (t@x.es)']); L.forget(s, 'mail.keep:t@x.es'); a.equal(L.forAgent(s, 'mail').length, 0);
});
