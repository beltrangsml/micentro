/* MiCentro · motor de la voz. Corre aparte (worker) para que la app no se pare mientras prepara las frases. */
import * as ort from './ort.mjs';
const CACHE = 'micentro-voz-1', at = f => new URL(f, import.meta.url).href;
const file = async f => { const c = await caches.open(CACHE), r = await c.match(at(f)); if (!r) throw new Error('falta ' + f); return r.arrayBuffer(); };
/* rehace el modelo: los pesos vienen en 8 bits, cada grupo con su escala */
function unpack(buf) {
  const n = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), src = new Uint8Array(buf, 4 + n), out = new Uint8Array(h.n);
  let from = 0, to = 0;
  for (const [o, count, g, p] of h.t) {
    out.set(src.subarray(from, p), to); to = o;
    const k = count / g, sc = new Float32Array(src.slice(p, p + k * 4).buffer), q = new Int8Array(src.buffer, src.byteOffset + p + k * 4, count), f = new Float32Array(count);
    for (let i = 0, a = 0; i < k; i++) { const s = sc[i]; for (let j = 0; j < g; j++, a++) f[a] = q[a] * s; }
    out.set(new Uint8Array(f.buffer), to); to += count * 4; from = p + k * 4 + count;
  }
  out.set(src.subarray(from), to); return out;
}
let S = null, busy = Promise.resolve();
async function open() {
  if (S) return;
  ort.env.wasm.numThreads = 1; ort.env.wasm.proxy = false; ort.env.wasm.wasmBinary = await file('ort.wasm');
  const m = unpack(await file('es.mcv'));
  S = await ort.InferenceSession.create(m, { executionProviders: ['wasm'], graphOptimizationLevel: 'all', enableCpuMemArena: false });
}
async function speak({ ids, sid, rate }) {
  await open();
  const big = BigInt64Array.from(ids, BigInt), T = ort.Tensor;
  const r = await S.run({ input: new T('int64', big, [1, ids.length]), input_lengths: new T('int64', BigInt64Array.of(BigInt(ids.length)), [1]), scales: new T('float32', Float32Array.of(.5, 1 / rate, .333), [3]), sid: new T('int64', BigInt64Array.of(BigInt(sid)), [1]) });
  return Float32Array.from(Object.values(r)[0].data);
}
self.onmessage = e => { const d = e.data; busy = busy.then(async () => {
  try { if (d.abrir) { await open(); postMessage({ n: d.n }); } else { const w = await speak(d); postMessage({ n: d.n, w }, [w.buffer]); } }
  catch (x) { postMessage({ n: d.n, error: String(x && x.message || x) }); }
}); };
