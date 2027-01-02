const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');

/* views-chat.js con lo mínimo de navegador para probar los adjuntos */
function load() {
  const inp = { click() {} }, frame = { srcdoc: '' }, leidos = [];
  const G = {
    Views: { safeDoc: h => 'SEGURO:' + h }, Act: {}, App: { render() {} }, Core: {}, Store: { s: {} },
    UI: { I: () => '', esc: t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), toast() {}, sheet: () => ({ el: { querySelector: q => (q === 'iframe' ? frame : null) } }) },
    Cloud: { ready: () => true, file: async p => { leidos.push(p); return '<p>hola</p>'; } },
    document: { addEventListener() {}, createElement: () => inp },
  };
  G.window = G;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/views-chat.js'), 'utf8'), G);
  return { G, inp, frame, leidos };
}

test('chat: se pueden adjuntar páginas HTML junto a los tipos de siempre', async () => {
  const { G, inp } = load();
  G.Act.chatAttach({ dataset: { s: 'uni' } });
  const a = inp.accept.split(',');
  for (const t of ['image/*', '.pdf', '.docx', '.pptx', '.xlsx', '.txt', '.csv', 'text/html', '.html', '.htm']) assert.ok(a.includes(t), t);
  inp.files = [{ name: '<b>web.html', type: 'text/html', size: 900 }];
  await inp.onchange();
  const bar = G.Views.chatBar('uni', []);
  assert.ok(bar.includes('&lt;b>web.html'));
  assert.ok(!/<iframe|<b>web/.test(bar));
});

test('chat: un HTML adjunto no se lee ni se enseña como página; los documentos de la IA sí', async () => {
  const { G, frame, leidos } = load();
  await G.Views.docSheet({ name: 'web.html', path: 'adjuntos/2027-01/a-web.html' });
  assert.deepStrictEqual(leidos, []);
  assert.match(frame.srcdoc, /no se abren dentro de la app/);
  await G.Views.docSheet({ name: 'Ensayo.docx', path: 'entregas/c1.docx' });
  assert.deepStrictEqual(leidos, ['entregas/c1.html']);
  assert.match(frame.srcdoc, /^SEGURO:/);
});
