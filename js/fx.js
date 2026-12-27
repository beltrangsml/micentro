/* MiCentro · movimiento. Todo se anima con element.animate(): no toca el contenido ni los estilos,
   así que si algo falla o el iPhone pide menos movimiento, la app se ve igual, solo que quieta. */
(function (G) {
  'use strict';
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const OUT = 'cubic-bezier(.2,.8,.2,1)', GLIDE = 'cubic-bezier(.3,0,.1,1)';
  const play = (el, kf, o) => { if (!el || !el.animate || calm()) return null; try { return el.animate(kf, typeof o === 'number' ? { duration: o, easing: OUT } : { easing: OUT, ...o }); } catch (e) { return null; } };
  const $$ = (r, q) => [...r.querySelectorAll(q)], seen = el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };

  /* ---- cifras que ruedan como un contador ---- */
  const NUM = '[data-count],[data-roll],.stat>b,.tile .big';
  let live = [];
  function roll(el, delay = 0) {
    if (calm() || !el || !el.animate || !/\d/.test(el.textContent)) return;
    const html = el.innerHTML, ends = []; let i = 0;
    const walk = n => [...n.childNodes].forEach(c => {
      if (c.nodeType === 1) { if (c.nodeName !== 'svg') walk(c); return; }
      if (c.nodeType !== 3 || !/\d/.test(c.nodeValue)) return;
      const f = document.createDocumentFragment();
      for (const ch of c.nodeValue) {
        if (!/\d/.test(ch)) { f.append(ch); continue; }
        const n2 = 5 + Math.min(i, 5) * 2, o = document.createElement('span'), col = document.createElement('span');
        o.className = 'od'; col.className = 'oc'; col.setAttribute('aria-hidden', 'true'); o.append(ch, col);
        for (let k = n2; k >= 0; k--) { const s = document.createElement('span'); s.textContent = (+ch - k + 100) % 10; col.append(s); }
        const a = col.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${-n2 / (n2 + 1) * 100}%)` }], { duration: 620 + i * 70, delay, easing: 'cubic-bezier(.15,.85,.2,1)', fill: 'both' });
        ends.push(a.finished.catch(() => {})); f.append(o); i++;
      }
      c.replaceWith(f);
    });
    walk(el);
    const it = { el, stop() { if (it.done) return; it.done = true; if (el.querySelector('.od')) el.innerHTML = html; live = live.filter(x => x !== it); } };
    live.push(it); Promise.all(ends).then(it.stop); setTimeout(it.stop, 2600 + delay);
  }
  const settle = () => live.slice().forEach(x => x.stop());
  const read = root => $$(root, NUM).map(e => e.textContent);

  /* ---- la tarjeta que tocas se abre y se convierte en la cabecera ---- */
  let from = null;
  function expand(app) {
    const f = from; from = null; const top = app.querySelector('.top,.nav'); if (!f || Date.now() - f.t > 700 || !top || calm()) return;
    const v = document.createElement('div'), r = top.getBoundingClientRect(), W = innerWidth, H = innerHeight;
    v.className = 'fx-open'; document.body.append(v);
    const a = play(v, [{ clipPath: `inset(${f.r.top}px ${W - f.r.right}px ${H - f.r.bottom}px ${f.r.left}px round 16px)`, opacity: .0 }, { opacity: 1, offset: .22 }, { clipPath: `inset(0px 0px ${H - Math.max(60, r.bottom)}px 0px round 0px)`, opacity: 1 }], { duration: 360, easing: GLIDE, fill: 'forwards' });
    const end = () => { const b = play(v, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }); setTimeout(() => v.remove(), b ? 210 : 0); };
    if (a) a.finished.then(end, () => v.remove()); else v.remove();
    $$(top, ':scope>*').forEach((x, i) => play(x, [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 240 + i * 50, fill: 'backwards' }));
  }

  /* ---- al entrar en una pantalla ---- */
  let io;
  function enter(app) {
    expand(app);
    $$(app, NUM).filter(seen).forEach((e, i) => roll(e, 60 + Math.min(i, 5) * 55));
    $$(app, '.wg>.cd,.grid2>.cd,.exs>*').filter(seen).forEach((e, i) => play(e, [{ opacity: 0, transform: 'translateY(26px) scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 560, delay: 60 + i * 65, fill: 'backwards' }));
    $$(app, '.list>.li,.evs>*').filter(seen).slice(0, 9).forEach((e, i) => play(e, [{ opacity: 0, transform: 'translateX(18px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 160 + i * 45, fill: 'backwards' }));
    $$(app, '.split i').forEach((e, i) => play(e, [{ transform: 'scaleX(0)', transformOrigin: 'left' }, { transform: 'none', transformOrigin: 'left' }], { duration: 520, delay: 260 + i * 70, fill: 'backwards' }));
    /* lo que está más abajo aparece cuando llegas a ello */
    if (io) io.disconnect(); if (!G.IntersectionObserver || calm()) return;
    const y0 = scrollY;
    io = new IntersectionObserver(es => es.forEach(x => { if (!x.isIntersecting) return; io.unobserve(x.target); if (scrollY <= y0) return; play(x.target, [{ opacity: .2, transform: 'translateY(34px) scale(.97)' }, { opacity: 1, transform: 'none' }], 520); }), { rootMargin: '0px 0px -60px 0px' });
    $$(app, '.view>.cd,.view>.grid2,.bx>.list>.li').filter(e => e.getBoundingClientRect().top > innerHeight - 120).forEach(e => io.observe(e));
  }
  /* cuando una cifra cambia sin salir de la pantalla, rueda hasta la nueva */
  function changed(app, before) { $$(app, NUM).forEach((e, i) => { if (before[i] !== undefined && before[i] !== e.textContent) roll(e); }); }

  /* ---- barra de abajo: el icono se dibuja y la marca se estira al viajar ---- */
  function draw(svg, dur = 520) { if (svg) $$(svg, 'path,circle,rect,line,polyline').forEach((p, i) => { let L; try { L = p.getTotalLength(); } catch (e) { return; } if (L) play(p, [{ strokeDasharray: `0 ${L}` }, { strokeDasharray: `${L} 0` }], { duration: dur, delay: 60 + i * 60, easing: GLIDE, fill: 'backwards' }); }); }
  function tab(bar, a) {
    if (!a) return; draw(a.querySelector('.svg'));
    play(bar, [{ clipPath: 'inset(0 calc(50% - 25px) round 10px)' }, { clipPath: 'inset(8px calc(50% - 38px) round 8px)', offset: .38 }, { clipPath: 'inset(0 calc(50% - 25px) round 10px)' }], { duration: 460, pseudoElement: ':before' });
  }
  const seg = s => play(s, [{ clipPath: 'inset(0 0 round 9px)' }, { clipPath: 'inset(5px 4% round 7px)', offset: .35 }, { clipPath: 'inset(0 0 round 9px)' }], { duration: 420, pseudoElement: ':before' });

  /* ---- el dedo: la tarjeta se hunde hacia donde tocas y vuelve con un muelle ---- */
  const SOFT = '.cd.tap,.pal,.al-i,.acts>*', HARD = '.btn,.chip,.circ,.pill,.swc,.cb-s,.day,.tag', spring = (s, t = '') => [{ transform: s }, { transform: `${t}scale(1.022)`, offset: .38 }, { transform: 'scale(.994)', offset: .66 }, { transform: 'none' }];
  let down = null, last = [innerWidth / 2, innerHeight / 2];
  addEventListener('pointerdown', e => {
    last = [e.clientX, e.clientY]; const el = e.target.closest && (e.target.closest(HARD) || e.target.closest(SOFT)); if (!el || el.disabled || calm()) return;
    const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5, big = el.matches(SOFT) && !el.matches(HARD);
    const s = big ? `perspective(700px) rotateX(${(-y * 7).toFixed(1)}deg) rotateY(${(x * Math.min(8, 1400 / r.width)).toFixed(1)}deg) scale(.968)` : `scale(${r.width > 200 ? .972 : .92})`;
    down = { el, s, a: play(el, [{ transform: 'none' }, { transform: s }], { duration: 170, fill: 'forwards' }), id: e.pointerId };
    el.style.setProperty('--px', (e.clientX - r.left).toFixed(0) + 'px'); el.style.setProperty('--py', (e.clientY - r.top).toFixed(0) + 'px');
  }, { passive: true });
  const up = () => { if (!down) return; const d = down; down = null; if (d.a) d.a.cancel(); play(d.el, spring(d.s), { duration: 520, easing: 'ease-out' }); };
  ['pointerup', 'pointercancel'].forEach(k => addEventListener(k, up, { passive: true }));

  /* toque físico en iPhone: Safari lo da al mover un interruptor nativo; si no existe, no pasa nada */
  let sw;
  function tick() {
    if (calm() || !('ontouchstart' in G)) return;
    if (!sw) { sw = document.createElement('label'); sw.className = 'fx-tick'; sw.setAttribute('aria-hidden', 'true'); sw.innerHTML = '<input type="checkbox" switch tabindex="-1">'; sw.addEventListener('click', e => e.stopPropagation()); document.body.append(sw); }
    try { sw.click(); } catch (e) { /* sin vibración */ }
  }

  /* algo hecho: un estallido corto donde has tocado */
  function burst() {
    if (calm()) return; const b = document.createElement('div'); b.className = 'fx-burst'; b.style.left = last[0] + 'px'; b.style.top = last[1] + 'px'; document.body.append(b);
    for (let i = 0; i < 14; i++) { const p = document.createElement('i'), a = i / 14 * 6.283 + (i % 2) * .2, d = i % 2 ? 64 : 42; b.append(p); if (i % 3 === 0) p.className = 'c'; play(p, [{ transform: `rotate(${a}rad) translateX(6px) scaleX(.4)`, opacity: 1 }, { transform: `rotate(${a}rad) translateX(${d * .7}px) scaleX(1.5)`, opacity: 1, offset: .45 }, { transform: `rotate(${a}rad) translateX(${d}px) scaleX(0)`, opacity: 0 }], { duration: 620, fill: 'both' }); }
    const o = document.createElement('u'); b.append(o); play(o, [{ transform: 'scale(.2)', opacity: .7 }, { transform: 'scale(1)', opacity: 0 }], { duration: 560, fill: 'both' });
    setTimeout(() => b.remove(), 700);
  }

  addEventListener('click', e => {
    const c = e.target.closest && e.target.closest('a.kp,a.tile,a.ch1,a.cd.tap'); if (c && c.getAttribute('href')) from = { r: c.getBoundingClientRect(), t: Date.now() };
    const s = e.target.closest && e.target.closest('.seg'); if (s) seg(s);
    if (e.target.closest && e.target.closest('.tab a,.seg button,.chip,.sw,.ckb,[data-act=togglePaid],[data-act=rate],[data-act=noteKnown],.btn.pri')) tick();
  }, true);

  /* la cabecera se aleja mientras bajas */
  let raf = 0;
  addEventListener('scroll', () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; const t = document.querySelector('#app .top'); if (!t || calm()) return; t.style.setProperty('--sc', Math.max(0, Math.min(1, scrollY / Math.max(120, t.offsetHeight - 80))).toFixed(3)); }); }, { passive: true });

  /* cambio de colores: la paleta nueva se extiende como tinta desde donde has tocado */
  function wipe(color, apply) {
    if (calm() || !document.body.animate) return apply(); const v = document.createElement('div'), [x, y] = last; v.className = 'fx-ink'; v.style.background = color; document.body.append(v);
    const a = play(v, [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)).toFixed(0)}px at ${x}px ${y}px)` }], { duration: 460, easing: GLIDE, fill: 'forwards' });
    let ok = 0; const go = () => { if (ok) return; ok = 1; apply(); const b = play(v, [{ opacity: 1 }, { opacity: 0 }], { duration: 380, fill: 'forwards' }); setTimeout(() => v.remove(), b ? 390 : 0); };
    if (a) a.finished.then(go, go); setTimeout(go, 700);
  }

  G.FX = { wipe, enter, changed, read, settle, roll, tab, draw, burst, tick, play };
})(window);
