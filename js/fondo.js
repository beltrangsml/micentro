/* MiCentro · fondo vivo de la cabecera. El movimiento real de cada foto lo hace js/fondogl.js con la tarjeta gráfica;
   si el móvil no puede, quedan aquí la foto con luz y unas partículas sencillas. Solo trabaja cuando se ve, y se queda quieto con «Reducir movimiento». */
(function (G) {
  'use strict';
  /* n partículas · v velocidad [x,y] px/s · r radio · c color · y zona vertical · b balanceo · t parpadeo · f fundido al subir */
  const M = {
    grafito: { n: 32, v: [54, 3], r: [.5, 1.3], c: '244,212,152', y: [.3, 1], b: 7, t: .7, o: .5, s: 7 },
    blanco: { n: 16, v: [7, -5], r: [1, 3.4], c: '214,232,255', y: [.35, 1], b: 9, t: .8, o: .5 },
    moca: { n: 7, v: [9, -.6], r: [46, 92], c: '233,218,186', y: [.1, .8], b: 5, t: .16, o: .1 },
    esmeralda: { n: 7, v: [10, -.4], r: [50, 96], c: '196,236,218', y: [.05, .75], b: 5, t: .16, o: .11, x: { n: 9, v: [3, -3], r: [1, 2.1], c: '236,248,160', y: [.45, 1], b: 16, t: 1.5, o: .8 } },
    arena: { n: 34, v: [58, -3], r: [.5, 1.3], c: '255,226,190', y: [.4, 1], b: 7, t: .6, o: .5, s: 7 },
    burdeos: { n: 18, v: [1.4, 0], r: [.9, 2.2], c: '255,214,176', y: [.56, .95], b: 3, t: 2.4, o: .85 },
    invierno: { n: 46, v: [-7, 21], r: [.8, 3], c: '255,255,255', y: [0, 1], b: 13, t: .3, o: .85, d: 1 },
    volcan: { n: 30, v: [7, -30], r: [.7, 2.1], c: '255,150,60', y: [0, 1], b: 12, t: 3.2, o: 1, f: 1, h: 1 },
    atardecer: { n: 20, v: [1.6, 0], r: [.9, 2.4], c: '255,232,170', y: [.56, .96], b: 3, t: 2.2, o: .9 },
    noche: { n: 34, v: [0, 0], r: [.6, 1.7], c: '226,236,255', y: [0, .62], b: 0, t: 1.5, o: 1, e: 1 },
  };
  const R = (a, b) => a + Math.random() * (b - a), calm = () => G.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
  /* posición de una partícula en el instante t: pura, para poder probarla */
  function at(p, m, t, w, h) {
    const Z = p.r + (m.s || 0) + 4, wrap = (v, a, b) => a + ((v - a) % (b - a) + (b - a)) % (b - a), k = m.d ? .45 + p.k * .75 : .7 + p.k * .6;
    const y0 = m.y[0] * h, y1 = m.y[1] * h, y = m.v[1] ? wrap(p.y * h + m.v[1] * k * t, y0 - Z, y1 + Z) : y0 + p.y * (y1 - y0), x = wrap(p.x * w + m.v[0] * k * t + Math.sin(t * .6 + p.a) * m.b, -Z, w + Z);
    let o = m.o * (1 - Math.min(.92, m.t * .5) * (.5 + .5 * Math.sin(t * (.7 + p.k) * (1 + m.t * .4) + p.a))); if (m.f) o *= Math.max(0, Math.min(1, (y - y0) / (h * .55)));
    return [x, y, Math.max(0, Math.min(1, o))];
  }
  const make = m => Array.from({ length: m.n }, () => { const k = Math.random(); return { x: Math.random(), y: Math.random(), k, a: R(0, 6.28), r: m.r[0] + (m.r[1] - m.r[0]) * k * k }; });
  const sprites = {};
  function dot(c, soft) { const id = c + soft; if (sprites[id]) return sprites[id]; const s = document.createElement('canvas'); s.width = s.height = 64; const x = s.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, `rgba(${c},1)`); g.addColorStop(soft ? .5 : .42, `rgba(${c},${soft ? .42 : .9})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return (sprites[id] = s); }

  let key = '', layers = [], raf = 0, last = 0, live = false, slow = 0, t0 = 0, star = null, next = 6;
  const cv = () => document.querySelector('#app .top .ft canvas');
  /* el lienzo de la tarjeta gráfica es siempre el mismo: pasa de una pantalla a otra sin volver a empezar */
  function paint(t) { let c = cv(); if (!c) return; if (live) { const g = G.FondoGL.el(); if (c !== g) c.replaceWith(g); if (G.FondoGL.draw(t)) return; live = false; document.documentElement.removeAttribute('data-gl'); } if (G.FondoGL && c === G.FondoGL.el()) { const n = document.createElement('canvas'); c.replaceWith(n); c = n; } draw(c, t); }
  function draw(c, t) {
    const w = c.clientWidth, h = c.clientHeight, D = Math.min(2, G.devicePixelRatio || 1); if (!w || !h) return;
    if (c.width !== Math.round(w * D) || c.height !== Math.round(h * D)) { c.width = Math.round(w * D); c.height = Math.round(h * D); }
    const x = c.getContext('2d'); x.setTransform(D, 0, 0, D, 0, 0); x.clearRect(0, 0, w, h);
    for (const [m, P] of layers) { const im = dot(m.c, m.r[1] > 20); for (const p of P) { const [px, py, o] = at(p, m, t, w, h); if (o < .02) continue; x.globalAlpha = o;
      if (m.h) { x.globalAlpha = o * .3; const g = p.r * 5; x.drawImage(im, px - g, py - g, g * 2, g * 2); x.globalAlpha = o; }
      if (m.s) x.drawImage(im, px - m.s, py - p.r * .6, m.s * 2, p.r * 1.2); else x.drawImage(im, px - p.r * 1.3, py - p.r * 1.3, p.r * 2.6, p.r * 2.6); } }
    if (layers[0] && layers[0][0].e) {   /* de vez en cuando, una estrella fugaz */
      if (!star && t > next) { star = { x: R(w * .45, w * .95), y: R(4, h * .22), t }; next = t + R(9, 18); }
      if (star) { const q = (t - star.t) / .9; if (q > 1) star = null; else { const X = star.x - q * 120, Y = star.y + q * 52, g = x.createLinearGradient(X, Y, X + 46, Y - 20); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.globalAlpha = Math.sin(Math.PI * q); x.strokeStyle = g; x.lineWidth = 1.5; x.lineCap = 'round'; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + 46, Y - 20); x.stroke(); } }
    }
    x.globalAlpha = 1;
  }
  function loop(n) {
    raf = 0; const c = cv(); if (!c || document.hidden || calm()) return;
    if (n - last >= 31) { if (live && n - last < 400) { slow = n - last > 48 ? slow + 1 : Math.max(0, slow - .5); if (slow > 24) { slow = 0; if (!G.FondoGL.ease()) { live = false; document.documentElement.removeAttribute('data-gl'); } } } last = n; if (scrollY < 240 && !document.documentElement.classList.contains('lock-scroll')) paint((n - t0) / 1000 + 20); }   // 30 por segundo como mucho, y nada si no se ve
    raf = requestAnimationFrame(loop);
  }
  /* la foto entra con un fundido la primera vez; después ya está guardada */
  const ok = {};
  function photo(k) {
    const d = document.documentElement, go = () => { live = !!(ok[k] && G.FondoGL && G.FondoGL.load(k, ok[k])); d.toggleAttribute('data-gl', live); if (calm()) paint(20); };
    live = false; if (ok[k]) { d.dataset.foto = k; go(); return; } delete d.dataset.foto; d.removeAttribute('data-gl');
    const im = new Image(); const on = () => { if (d.dataset.color === k) d.dataset.foto = k; }; im.onload = () => { ok[k] = im; on(); if (d.dataset.color === k) go(); }; im.onerror = on; im.src = `fotos/${k}.webp`;
  }
  function sync() {
    const k = document.documentElement.dataset.color || 'blanco';
    if (k !== key) { key = k; const m = M[k]; layers = m ? [m, m.x].filter(Boolean).map(x => [x, make(x)]) : []; star = null; photo(k); }
    if (!cv()) return; if (calm()) { paint(20); return; }
    if (!raf) { if (!t0) t0 = performance.now(); raf = requestAnimationFrame(loop); }
  }
  if (G.document && document.addEventListener) document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  G.Fondo = { sync, at, make, M, HTML: '<div class="ft" aria-hidden="true"><i></i><b></b><canvas></canvas></div>' };
})(typeof window !== 'undefined' ? window : globalThis);
