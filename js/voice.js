/* MiCentro · voz.
   Primero la voz propia (Lucía o Mateo): natural, de España, gratis y sin internet; se baja una vez.
   Si no está, las voces que el iPhone presta a las webs: Premium > Mejorada > Siri > normal.
   Prepara el texto para que suene hablado (importes, horas, símbolos) y lo lee por frases,
   con pausas naturales. Funciones puras (score, speakable, sentences) probadas en Node. */
(function (G) {
  'use strict';
  const NOVELTY = /\b(eddy|flo|grandma|grandpa|abuel[oa]|reed|rocko|sandy|shelley|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|albert|fred|junior|kathy|ralph)\b/i;
  const NICE = /(m[oó]nica|marisol|paulina|jorge|diego|juan|lucia|luc[ií]a|elvira|alvaro|[aá]lvaro|helena|laura|pablo|dalia|jimena)/i;

  function score(v) {
    if (!v || !/^es/i.test(v.lang || '')) return -1;
    const n = (v.name || '') + ' ' + (v.voiceURI || '');
    if (NOVELTY.test(n)) return -1;
    let s = 0;
    if (/premium/i.test(n)) s += 60;
    if (/enhanced|mejorad|neural|natural/i.test(n)) s += 45;
    if (/siri/i.test(n)) s += 35;
    if (/compact/i.test(n)) s -= 15;
    if (/google/i.test(n)) s += 20;               // en ordenadores con Chrome
    if (/^es[-_]ES/i.test(v.lang)) s += 12; else if (/^es[-_](MX|US|419)/i.test(v.lang)) s += 6;
    if (NICE.test(n)) s += 8;
    if (v.localService) s += 2;
    return s;
  }
  const quality = v => { if (v && v.own) return 'Natural'; const n = (v.name || '') + ' ' + (v.voiceURI || ''); return /premium/i.test(n) ? 'Premium' : /enhanced|mejorad|neural|natural/i.test(n) ? 'Mejorada' : /siri/i.test(n) ? 'Siri' : 'Estándar'; };
  const label = v => v.own ? v.name : (v.name || '').replace(/\s*\((enhanced|premium|mejorada|compact)\)/ig, '').replace(/com\.apple\.\S+/i, '').replace(/^(microsoft|google)\s+/i, '').replace(/\s+-\s+.*$/, '').replace(/\s*\(espa[ñn]ol.*\)$/i, '').trim();

  /* Texto escrito -> texto para decir en voz alta */
  function speakable(t) {
    return String(t || '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/(\d{1,3}(?:\.\d{3})*),(\d{2})\s?€/g, (_, e, c) => `${e.replace(/\./g, '')} euros${c !== '00' ? ' con ' + +c : ''}`)
      .replace(/(\d{1,3}(?:\.\d{3})*)\s?€/g, (_, e) => `${e.replace(/\./g, '')} euros`)
      .replace(/(\b(?:(?:a|de|hasta|desde) )?las? |\b(?:de|hasta|desde|a) )?\b([01]?\d|2[0-3]):([0-5]\d)\b/g, (_, pre, h, m) => (pre || 'a las ') + +h + (m === '00' ? '' : m === '30' ? ' y media' : ' y ' + +m))
      .replace(/\s?·\s?/g, ', ').replace(/\s?—\s?/g, ', ')
      .replace(/(\d+)\s?%/g, '$1 por ciento')
      .replace(/\bH₀\b/g, 'hache cero').replace(/\bH₁\b/g, 'hache uno').replace(/α/g, 'alfa').replace(/β/g, 'beta')
      .replace(/\s+/g, ' ').replace(/\s+([.,;:!?])/g, '$1').trim();
  }
  /* En frases cortas: cada una es una pausa natural */
  /* (el punto de «aula 2.14» no acaba la frase: solo cuenta si detrás hay un espacio) */
  const sentences = t => (speakable(t).match(/(?:[^.!?;:]|[.!?;:]+(?=[^\s.!?;:]))+[.!?;:]*/g) || []).map(s => s.trim()).filter(s => s.length > 1);

  /* ---------- la voz propia: se baja una vez, vive en el iPhone y habla sin internet ---------- */
  const CACHE = 'micentro-voz-1', RATE = 22050, MB = 35, PACK = [['voz/ort.mjs', 77e3], ['voz/ort.wasm', 14848852], ['voz/es.mcv', 20044049], ['voz/sonidos.json', 1900]];
  const OWN = [{ own: 1, sid: 1, name: 'Lucía', voiceURI: 'mc:lucia', lang: 'es-ES', sub: 'Mujer · España', demo: 'voz/lucia.mp3' }, { own: 1, sid: 0, name: 'Mateo', voiceURI: 'mc:mateo', lang: 'es-ES', sub: 'Hombre · España', demo: 'voz/mateo.mp3' }];
  let state = 'no', map = null, W = null, jobs = {}, seq = 0, idle = 0;
  const abs = f => new URL(f, document.baseURI).href;
  const able = () => typeof caches !== 'undefined' && typeof Worker !== 'undefined' && typeof WebAssembly !== 'undefined';
  async function check() {
    if (!able()) return false;
    try { const c = await caches.open(CACHE), h = await Promise.all(PACK.map(f => c.match(abs(f[0])))); if (h.every(Boolean)) { map = await h[3].json(); if (state === 'no') state = 'lista'; } } catch (e) { /* sin almacén */ }
    return state === 'lista';
  }
  async function install(onStep) {
    if (state === 'lista') return true; if (state === 'bajando') return false; if (!able()) throw new Error('Este navegador no puede guardar la voz');
    state = 'bajando'; const total = PACK.reduce((a, f) => a + f[1], 0); let got = 0;
    try {
      try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* da igual */ }
      const c = await caches.open(CACHE);
      for (const [f, size] of PACK) {
        if (await c.match(abs(f))) { got += size; onStep && onStep(got / total); continue; }
        const r = await fetch(abs(f), { cache: 'no-cache' }); if (!r.ok) throw new Error('No he podido bajar la voz');
        const type = /mjs$/.test(f) ? 'text/javascript' : r.headers.get('content-type') || 'application/octet-stream', parts = []; let n = 0;
        if (r.body && r.body.getReader) { const rd = r.body.getReader(); for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; onStep && onStep(Math.min(.99, (got + Math.min(n, size)) / total)); } } else { const b = await r.arrayBuffer(); parts.push(b); n = b.byteLength; }
        if (size > 1e6 && n !== size) throw new Error('La descarga se ha cortado. Prueba otra vez');
        await c.put(abs(f), new Response(new Blob(parts, { type }), { headers: { 'content-type': type } })); got += size;
      }
      state = 'no'; if (!(await check())) throw new Error('No queda sitio en el iPhone para la voz');
      onStep && onStep(1); return true;
    } catch (e) { state = 'no'; throw e; }
  }
  async function remove() { stop(); close(); state = 'no'; map = null; if (able()) await caches.delete(CACHE); }
  function close() { if (W) W.terminate(); W = null; Object.values(jobs).forEach(j => j.no(new Error('cerrada'))); jobs = {}; }
  function ask(msg) {
    clearTimeout(idle); idle = setTimeout(() => { if (!speaking) close(); }, 90000);   // al rato suelta la memoria
    if (!W) { W = new Worker(abs('voz/motor.js'), { type: 'module' }); W.onmessage = e => { const j = jobs[e.data.n]; delete jobs[e.data.n]; if (j) e.data.error ? j.no(new Error(e.data.error)) : j.ok(e.data.w); }; W.onerror = e => { e.preventDefault && e.preventDefault(); close(); }; }
    return new Promise((ok, no) => { const n = ++seq; jobs[n] = { ok, no }; W.postMessage(Object.assign({ n }, msg)); });
  }
  const warm = () => { if (state === 'lista' && current() && current().own) ask({ abrir: 1 }).catch(() => {}); };
  /* junta las frases muy cortas con la siguiente: así no suena a trompicones */
  function chunks(text) { const o = []; sentences(text).forEach(x => { const l = o[o.length - 1]; if (l && (l.length < 26 || x.length < 9) && l.length + x.length < 170) o[o.length - 1] = l + ' ' + x; else o.push(x); });
    /* la primera, más corta: así empieza a hablar antes */
    const m = o[0] && o[0].length > 55 && /^.{16,60}?,(?=\s)/.exec(o[0]); if (m) o.splice(0, 1, m[0], o[0].slice(m[0].length).trim()); return o; }
  /* onda -> archivo de audio: volumen parejo, bordes suaves y una pausa al final */
  function wav(x, gap) {
    let e = 0, n = 0, mx = 0; for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > .02) { e += a * a; n++; } if (a > mx) mx = a; }
    const g = Math.min(.13 / Math.sqrt(e / (n || 1) || 1), 4), lim = v => (v > .8 ? .8 + (1 - Math.exp(-(v - .8) * 5)) * .18 : v < -.8 ? -.8 - (1 - Math.exp((v + .8) * 5)) * .18 : v);
    const len = x.length + Math.round(gap * RATE), b = new DataView(new ArrayBuffer(44 + len * 2)), s = (o, t) => { for (let i = 0; i < t.length; i++) b.setUint8(o + i, t.charCodeAt(i)); };
    s(0, 'RIFF'); b.setUint32(4, 36 + len * 2, true); s(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, RATE, true); b.setUint32(28, RATE * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); s(36, 'data'); b.setUint32(40, len * 2, true);
    const env = []; let acc = 0; const step = Math.round(RATE / 30);
    for (let i = 0; i < x.length; i++) { const f = Math.min(1, i / 200, (x.length - i) / 400), v = lim(x[i] * g) * f; b.setInt16(44 + i * 2, v * 32767, true); acc += v * v; if ((i + 1) % step === 0) { env.push(Math.min(1, Math.sqrt(acc / step) * 4.5)); acc = 0; } }
    return { blob: new Blob([b.buffer], { type: 'audio/wav' }), env };
  }

  /* ---------- en el navegador ---------- */
  const has = () => typeof speechSynthesis !== 'undefined';
  let cache = [];
  const load = () => { if (has()) cache = speechSynthesis.getVoices(); return cache; };
  if (has()) { load(); speechSynthesis.addEventListener && speechSynthesis.addEventListener('voiceschanged', load); }
  const system = () => (cache.length ? cache : load()).filter(v => score(v) >= 0).sort((a, b) => score(b) - score(a));
  const list = () => (state === 'lista' ? OWN : []).concat(system());
  function current() {
    const want = G.Store && G.Store.s.settings.voice, L = list();
    return (want && L.find(v => v.voiceURI === want)) || L[0] || null;
  }
  let speaking = false, turn = 0, el = null, url = '', finish = null;
  const listeners = []; const tell = (k, d) => listeners.forEach(f => { try { f(k, d); } catch (e) { /* la voz sigue */ } });
  const session = t => { try { if (navigator.audioSession) navigator.audioSession.type = t; } catch (e) { /* sin control de audio */ } };
  function player() { if (!el) { el = new Audio(); el.preload = 'auto'; el.setAttribute('playsinline', ''); } return el; }
  const SILENT = 'data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAIlYAAESsAAACABAAZGF0YQgAAAAAAAAAAAAAAA==';
  function stop() {
    turn++; const was = speaking; speaking = false; if (has()) speechSynthesis.cancel();
    if (el) { el.onended = el.onerror = null; el.pause(); } if (url) { URL.revokeObjectURL(url); url = ''; }
    try { if (navigator.mediaSession && was) { navigator.mediaSession.playbackState = 'none'; navigator.mediaSession.metadata = null; } } catch (e) { /* nada */ }
    if (was) tell('fin'); const f = finish; finish = null; if (f) f(false);
  }
  function pause() { if (!speaking || !el || !url) return; if (el.paused) el.play().catch(stop); else el.pause(); tell('pausa', el.paused); }
  /* mandos en la pantalla de bloqueo y en los auriculares, como cualquier audio del iPhone */
  function lock(title) {
    const m = navigator.mediaSession; if (!m || typeof MediaMetadata === 'undefined') return;
    try { m.metadata = new MediaMetadata({ title: title || 'MiCentro', artist: 'MiCentro', artwork: [{ src: abs('icons/grafito-512.png'), sizes: '512x512', type: 'image/png' }] }); m.setActionHandler('play', () => { if (el && el.paused) pause(); }); m.setActionHandler('pause', () => { if (el && !el.paused) pause(); }); m.setActionHandler('stop', stop); } catch (e) { /* iPhone antiguo */ }
  }
  /* Lee el texto. Devuelve una promesa que acaba al terminar (o al parar). */
  function say(text, { voice, rate, title } = {}) {
    stop(); const v = voice || current(); if (!v && !has()) return Promise.resolve(false);
    const r = rate || (G.Store && G.Store.s.settings.voiceRate) || 1;
    return v && v.own ? sayOwn(text, v, r, title) : saySystem(text, v, r);
  }
  function sayOwn(text, v, r, title) {
    const me = ++turn, parts = chunks(text), F = G.Fonetica, a = player(); if (!parts.length) return Promise.resolve(true);
    speaking = true; session('playback'); lock(title); tell('empieza', { text: parts[0], voice: v });
    a.onended = a.onerror = null; a.src = SILENT; a.play().catch(() => {});   // iOS solo deja sonar si empieza con tu toque
    const ready = [], make = i => ready[i] || (ready[i] = i < parts.length ? ask({ ids: F.ids(F.ipa(parts[i]), map), sid: v.sid, rate: r }).then(w => wav(w, /[.!?]$/.test(parts[i]) ? .24 : .1)) : Promise.resolve(null));
    return new Promise(done => {
      finish = done;
      const bad = e => { if (me !== turn) return; console.warn('voz', e); const s = system()[0], left = parts.slice(bad.i || 0).join(' '); turn++; finish = null; speaking = false; tell('fin'); if (s) saySystem(left, s, r).then(done); else { tell('error'); done(false); } };
      const go = async i => {
        bad.i = i; let p; try { p = await make(i); } catch (e) { return bad(e); }
        if (me !== turn) return; if (!p) { finish = null; stop(); return done(true); }
        make(i + 1).catch(() => {}); if (i) ready[i - 1] = Promise.resolve(null);
        if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(p.blob);
        a.onended = () => { if (me === turn) go(i + 1); }; a.onerror = () => bad(new Error('audio')); a.src = url;
        try { await a.play(); if (me === turn) { session('playback'); if (navigator.mediaSession) navigator.mediaSession.playbackState = 'playing'; tell('frase', { text: parts[i], env: p.env, at: () => a.currentTime, n: i, de: parts.length }); } } catch (e) { if (me === turn && e.name !== 'AbortError') bad(e); }
      };
      make(0).catch(() => {}); go(0);
    });
  }
  function saySystem(text, v, r) {
    if (!has()) return Promise.resolve(false);
    const me = ++turn, parts = sentences(text); speaking = true; session('auto'); tell('empieza', { text: parts[0] || '', voice: v });
    return new Promise(done => {
      let i = 0; finish = done;
      const end = ok => { if (me !== turn) return; finish = null; speaking = false; turn++; tell('fin'); done(ok); };
      const next = () => {
        if (me !== turn) return; if (i >= parts.length) return end(true);
        const u = new SpeechSynthesisUtterance(parts[i++]);
        if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'es-ES';
        u.rate = r * (v && quality(v) === 'Estándar' ? 0.95 : 1); u.pitch = 1;
        u.onstart = () => { if (me === turn) tell('frase', { text: u.text, n: i - 1, de: parts.length }); };
        u.onend = () => setTimeout(next, /[.!?]$/.test(u.text) ? 140 : 60);
        u.onerror = () => end(false);
        speechSynthesis.speak(u);
      };
      next();
    });
  }
  /* una muestra ya grabada, para oírla antes de bajarla */
  function sample(v) { stop(); const me = ++turn, a = player(); session('playback'); a.onended = a.onerror = null; a.src = abs(v.demo); speaking = true; a.onended = a.onerror = () => { if (me === turn) speaking = false; }; return a.play().catch(() => { if (me === turn) speaking = false; }); }

  G.Voice = { score, quality, label, speakable, sentences, chunks, wav, list, system, OWN, MB, current, say, stop, pause, sample, install, remove, check, warm, able, can: () => state === 'lista' || has(), on: f => listeners.push(f), get state() { return state; }, get speaking() { return speaking; } };
  if (typeof document !== 'undefined') check();
})(typeof window !== 'undefined' ? window : globalThis);
