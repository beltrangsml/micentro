/* MiCentro · manejo como en iOS: mantener pulsado, deslizar filas, tirar para actualizar,
   barra que se encoge al bajar y se recorre con el dedo, e interruptores nativos que vibran. */
(function (G) {
  'use strict';
  const { I, esc } = UI, V = G.Views, A = G.Act, S = () => Store.s;
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, wait = ms => new Promise(r => setTimeout(r, ms));
  const feel = k => { Sound.play(k); FX.tick(); };
  /* tras un gesto, el toque que llega después no cuenta */
  let mute = 0; addEventListener('click', e => { if (Date.now() < mute && e.isTrusted) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  const swallow = (ms = 450) => { mute = Date.now() + ms; };

  /* ---------- borrar, siempre con tu permiso ---------- */
  A.evDel = async el => {
    const e = S().events.find(x => x.id === el.dataset.id); if (!e) return;
    if (!(await UI.confirmSheet({ icon: 'trash', color: 'var(--red)', title: `¿Borrar «${e.title}»?`, sub: `${Core.relDay(e.start)} a las ${Core.hhmm(e.start)}`, ok: 'Borrar', danger: true }))) return;
    Store.update(s => (s.events = s.events.filter(x => x.id !== e.id))); Sound.play('del'); UI.toast('Borrado', 'trash', 'var(--g)'); App.render();
  };
  const copy = async t => { try { await navigator.clipboard.writeText(t); UI.toast('Copiado'); } catch (e) { UI.toast('No he podido copiarlo', 'x', 'var(--red)'); } };
  const say = (t, title) => () => (Voice.can() ? Voice.say(t, { title }) : V.voiceSheet());

  /* ---------- qué se puede hacer con cada cosa ---------- */
  function options(el) {
    const id = el.dataset.id, act = el.dataset.act, go = el.dataset.go || el.getAttribute('href') || '';
    if (act === 'openDraft') { const m = S().mail.urgent.find(x => x.id === id); return m && [['edit', 'Ver la respuesta', () => A.openDraft(el)], ['head', 'Escuchar el correo', say(`Correo de ${m.from}. ${m.subject}. ${m.preview || ''}`, m.from)], ['spark', 'Preguntar a la IA', () => V.askChat('mail', `Sobre el correo de ${m.from} («${m.subject}»): `)], ['trash', 'Borrar', () => A.mailTrash(el), 1]]; }
    const bin = el.querySelector && el.querySelector('[data-act=mailTrash]');
    if (bin) { const m = S().mail.fyi.find(x => (x.id || x.title) === bin.dataset.id); return m && [['head', 'Escuchar', say(`${m.title}. ${m.sub || ''}`, 'Correo')], ['spark', 'Preguntar a la IA', () => V.askChat('mail', `Sobre «${m.title}»: `)], ['trash', 'Borrar', () => A.mailTrash(bin), 1]]; }
    if (act === 'recat') return [['edit', 'Cambiar la categoría', () => A.recat(el)], ['trash', 'Borrar', () => A.delMove(el), 1]];
    if (act === 'evDetail') { const e = S().events.find(x => x.id === id); return e && [['cal', 'Ver', () => A.evDetail(el)], ['head', 'Escuchar', say(`${e.title}, ${Core.longDate(e.start)}, a las ${Core.hhmm(e.start)}${e.place ? ', en ' + e.place : ''}.`, 'Agenda')], ['trash', 'Borrar', () => A.evDel(el), 1]]; }
    const t = /^#\/tarea\/([\w-]+)$/.exec(go); if (t) { const x = S().tasks.find(k => k.id === t[1]); return x && [['doc', 'Abrir', () => { location.hash = go; }], ['spark', 'Preguntar a la IA', () => V.askChat('uni', `Sobre la entrega «${x.title}»: `)]]; }
    if (el.matches('.msg')) { const b = el.querySelector('[data-act=hear]'), p = el.querySelector('p'); if (!p) return null; const txt = p.innerText; return [['doc', 'Copiar', () => copy(txt)]].concat(b ? [['head', 'Escuchar', () => A.hear(b)]] : []); }
    return null;
  }
  const HOLD = '.li[data-act=openDraft],.li[data-act=recat],.li[data-act=evDetail],[data-act=evDetail],[data-go^="#/tarea/"],.msg,.li.top-a';

  /* ---------- mantener pulsado: se levanta y sale el menú ---------- */
  let held = null, menu = null;
  const block = e => { if (menu || (row && row.on)) e.cancelable && e.preventDefault(); };
  function lift(el, ops) {
    feel('menu'); swallow(600); const r = el.getBoundingClientRect(), back = document.createElement('div'), copyEl = el.cloneNode(true), list = document.createElement('div'), sel = getSelection && getSelection();
    if (sel && sel.removeAllRanges) sel.removeAllRanges();
    back.className = 'cm'; copyEl.className += ' cm-p'; copyEl.removeAttribute('data-act'); copyEl.removeAttribute('data-go'); copyEl.querySelectorAll('[id]').forEach(x => x.removeAttribute('id'));
    const h = Math.min(r.height, innerHeight * .4), mh = ops.length * 48 + 2, top0 = 60, need = h + 12 + mh, y = Math.max(top0, Math.min(r.top, innerHeight - need - 40));
    Object.assign(copyEl.style, { left: r.left + 'px', width: r.width + 'px', top: y + 'px', height: (el.matches('.li') ? h - 24 : h) + 'px' });
    list.className = 'cm-l'; list.setAttribute('role', 'menu'); list.innerHTML = ops.map((o, i) => `<button role="menuitem" class="${o[3] ? 'red' : ''}" data-i="${i}">${esc(o[1])}${I(o[0], 18)}</button>`).join('');
    list.style.top = y + h + 12 + 'px'; const right = el.matches('.msg.me'); list.style[right ? 'right' : 'left'] = Math.max(16, right ? innerWidth - r.right : r.left) + 'px'; list.style.transformOrigin = right ? '100% 0' : '0 0';
    back.append(copyEl, list); document.body.append(back); document.documentElement.classList.add('lock-scroll');
    FX.play(back, [{ opacity: 0 }, { opacity: 1 }], 220); FX.play(copyEl, [{ transform: `translateY(${r.top - y}px) scale(.97)` }, { transform: 'scale(1.025)', offset: .6 }, { transform: 'none' }], 380); FX.play(list, [{ opacity: 0, transform: 'scale(.35)' }, { opacity: 1, transform: 'scale(1.03)', offset: .65 }, { opacity: 1, transform: 'none' }], 340);
    menu = { back, list, ops, hot: null, t: Date.now(), sheet: el.closest('.sheet') };
    list.addEventListener('click', e => { const b = e.target.closest('button'); if (b) pick(+b.dataset.i); });
    back.addEventListener('click', e => { if (!e.target.closest('.cm-l') && Date.now() - menu?.t > 500) drop(); });
  }
  function drop() { if (!menu) return; const m = menu; menu = null; document.documentElement.classList.remove('lock-scroll'); const a = FX.play(m.back, [{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' }); setTimeout(() => m.back.remove(), a ? 190 : 0); }
  async function pick(i) { const o = menu && menu.ops[i]; drop(); if (!o) return; await wait(140); o[2](); }
  const hot = (x, y) => { const b = document.elementFromPoint(x, y), k = b && b.closest && b.closest('.cm-l button'); if (k !== menu.hot) { if (menu.hot) menu.hot.classList.remove('hot'); if (k) { k.classList.add('hot'); FX.tick(); Sound.play('tab'); } menu.hot = k; } };

  addEventListener('pointerdown', e => {
    if (menu || e.button > 0) return; const el = e.target.closest && e.target.closest(HOLD); if (!el || el.closest('.sheet') || e.target.closest('.orig,.orig-t,.pill,.tb,.btn,input,textarea,iframe,.sw-a,.hear')) return;
    const p = held = { el, x: e.clientX, y: e.clientY, id: e.pointerId, t: setTimeout(() => { if (held !== p) return; const o = options(el); held = null; if (o && o.length && el.isConnected) { menuFinger = p.id; lift(el, o); } }, 430) };
  }, { passive: true });
  let menuFinger = null;
  addEventListener('pointermove', e => { if (held && Math.hypot(e.clientX - held.x, e.clientY - held.y) > 9) { clearTimeout(held.t); held = null; } if (menu && menuFinger === e.pointerId && Date.now() - menu.t > 150) hot(e.clientX, e.clientY); }, { passive: true });
  const free = e => { if (held) { clearTimeout(held.t); held = null; } if (menu && menuFinger === e.pointerId) { menuFinger = null; swallow(350); if (menu.hot && e.type === 'pointerup') { swallow(350); pick(+menu.hot.dataset.i); } } };
  addEventListener('pointerup', free, { passive: true }); addEventListener('pointercancel', e => { if (held) { clearTimeout(held.t); held = null; } }, { passive: true });
  addEventListener('scroll', () => { if (held) { clearTimeout(held.t); held = null; } }, { passive: true });
  addEventListener('keydown', e => { if (e.key === 'Escape') drop(); }); addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest(HOLD + ',.cm,.tab')) e.preventDefault(); });

  /* ---------- deslizar una fila hacia la izquierda para borrar ---------- */
  let row = null, opened = null;
  const binOf = el => (el.dataset.act === 'openDraft' ? () => A.mailTrash(el) : el.dataset.act === 'recat' ? () => A.delMove(el) : el.dataset.act === 'evDetail' && el.matches('.li') ? () => A.evDel(el) : (b => b && (() => A.mailTrash(b)))(el.querySelector('[data-act=mailTrash]')));
  const slide = (el, x, ms) => { el.style.transition = ms ? `transform ${ms}ms cubic-bezier(.2,.9,.25,1)` : 'none'; el.style.transform = x ? `translateX(${x}px)` : ''; el.style.setProperty('--sx', Math.max(84, -x) + 'px'); };
  function shut(r = opened) { if (!r) return; if (r === opened) opened = null; slide(r.el, 0, 280); setTimeout(() => { if (opened !== r && (!row || row.el !== r.el)) { r.btn.remove(); r.el.style.transition = ''; r.el.classList.remove('sliding'); } }, 290); }
  document.addEventListener('touchstart', e => {
    if (opened && !opened.el.contains(e.target)) { shut(); swallow(300); }
    if (e.touches.length > 1 || menu) return; const el = e.target.closest('.li'); if (!el || el.closest('.sheet') || e.target.closest('iframe,.orig.on,input,textarea,.sw-a')) return; const run = binOf(el); if (!run) return;
    const t = e.touches[0]; if (t.clientX < 26) return; row = { el, run, x: t.clientX, y: t.clientY, on: false, base: opened && opened.el === el ? -84 : 0, dx: 0, far: false };
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    block(e); if (!row) return; const t = e.touches[0], dx = t.clientX - row.x, dy = t.clientY - row.y;
    if (!row.on) { if (Math.abs(dy) > 9 && Math.abs(dy) > Math.abs(dx)) { row = null; return; } if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.2 || (dx > 0 && !row.base)) return;
      row.on = true; if (held) { clearTimeout(held.t); held = null; } row.el.classList.add('sliding'); if (opened && opened.el === row.el) row.btn = opened.btn; else { shut(); row.btn = document.createElement('button'); row.btn.className = 'sw-a'; row.btn.innerHTML = `${I('trash', 20)}<span>Borrar</span>`; row.btn.dataset.sound = 'no'; const r = row; r.btn.addEventListener('click', ev => { ev.preventDefault(); ev.stopPropagation(); feel('tap'); shut(); r.run(); }); row.el.append(row.btn); } }
    e.cancelable && e.preventDefault(); const w = row.el.offsetWidth; let x = row.base + dx; if (x > 0) x = x * .2; if (-x > w * .72) x = -(w * .72 + (-x - w * .72) * .25); row.dx = x; slide(row.el, x);
    const far = -x > w * .55; if (far !== row.far) { row.far = far; row.btn.classList.toggle('far', far); feel('tab'); }
  }, { passive: false });
  const letgo = () => { const r = row; row = null; if (!r || !r.on) return; swallow(300); if (r.far) { opened = r; r.btn.classList.remove('far'); shut(r); r.run(); } else if (r.dx < -42) { opened = r; slide(r.el, -84, 260); } else { opened = r; shut(r); } };
  document.addEventListener('touchend', letgo); document.addEventListener('touchcancel', letgo);

  /* ---------- tirar hacia abajo para actualizar ---------- */
  let pull = null, wheel = null, working = false;
  const TURN = '<svg viewBox="0 0 28 28" width="26" height="26" aria-hidden="true">' + Array.from({ length: 8 }, (_, i) => `<path d="M14 4.500v5" transform="rotate(${i * 45} 14 14)" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/>`).join('') + '</svg>';
  document.addEventListener('touchstart', e => { pull = null; if (working || menu || scrollY > 0 || e.touches.length > 1 || document.querySelector('.sheet,.vw') || e.target.closest('.tab,.chatbar,input,textarea,iframe,.vox')) return; const h = (location.hash || '#/panel').slice(2); if (!((S().ui && S().ui.tabs) || ['panel', 'correo', 'uni', 'dinero', 'agenda']).includes(h)) return; pull = { x: e.touches[0].clientX, y: e.touches[0].clientY, d: 0 }; }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (!pull || (row && row.on) || menu) return; const dy = e.touches[0].clientY - pull.y, dx = Math.abs(e.touches[0].clientX - pull.x); if (!wheel && (dy < 12 || dx > dy)) { if (dy < -4 || dx > 14) pull = null; return; } if (scrollY > 2) { pull = null; return; }
    if (!wheel) { wheel = document.createElement('div'); wheel.className = 'ptr'; wheel.setAttribute('role', 'status'); wheel.setAttribute('aria-label', 'Actualizar'); wheel.innerHTML = TURN; document.body.append(wheel); }
    const d = Math.min(120, dy * .5), k = Math.min(1, d / 62); if (k === 1 && pull.d < 62) feel('pop'); pull.d = d; wheel.style.transform = `translate(-50%,${d * .75}px)`; wheel.style.opacity = Math.min(1, k * 1.3); wheel.querySelectorAll('path').forEach((p, i) => (p.style.opacity = i < k * 8 ? .35 + i * .08 : 0));
  }, { passive: true });
  const endPull = async () => {
    const p = pull, w = wheel; pull = null; if (!w || working) return; const bye = () => { wheel = null; w.style.transition = 'transform .28s ease-in,opacity .28s'; w.style.transform = 'translate(-50%,-10px)'; w.style.opacity = 0; setTimeout(() => w.remove(), 300); };
    if (!p || p.d < 62) return bye(); working = true; w.classList.add('go'); w.style.transition = 'transform .3s cubic-bezier(.2,.9,.25,1)'; w.style.transform = 'translate(-50%,46px)'; w.querySelectorAll('path').forEach((x, i) => (x.style.opacity = .25 + i * .1));
    try { await Promise.race([Promise.all([wait(750), G.Cloud.sync()]), wait(9000)]); } catch (e) { /* sin conexión: se queda lo que hay */ } working = false; bye(); App.render();
  };
  document.addEventListener('touchend', endPull); document.addEventListener('touchcancel', endPull);

  /* ---------- barra de abajo: se encoge al bajar, vuelve al subir ---------- */
  let y0 = 0, acc = 0;
  const small = on => document.body.classList.toggle('min', on);
  addEventListener('scroll', () => {
    const y = Math.max(0, scrollY), d = y - y0; y0 = y; if (document.querySelector('.chatbar.open')) return small(false); if (y < 40 || y + innerHeight > document.documentElement.scrollHeight - 24) { acc = 0; return small(false); }
    acc = Math.sign(d) === Math.sign(acc) ? acc + d : d; if (acc > 36) small(true); else if (acc < -22) small(false);
  }, { passive: true });
  addEventListener('hashchange', () => { acc = 0; y0 = 0; small(false); shut(); drop(); });
  /* tocar la pestaña en la que ya estás: arriba del todo */
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('.tab a'); if (a && a.classList.contains('on') && a.getAttribute('href') === (location.hash || '#/panel')) { e.preventDefault(); scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); } });
  /* recorrer las pestañas sin levantar el dedo */
  let scrub = null;
  document.addEventListener('touchstart', e => { const t = e.target.closest('.tab'); scrub = t && e.touches.length === 1 ? { t, x: e.touches[0].clientX, a: null, on: false } : null; }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (!scrub) return; const x = e.touches[0].clientX; if (!scrub.on && Math.abs(x - scrub.x) < 14) return; scrub.on = true; e.cancelable && e.preventDefault(); scrub.t.classList.add('scrub'); const L = [...scrub.t.querySelectorAll('a')], r = scrub.t.getBoundingClientRect(), i = Math.max(0, Math.min(L.length - 1, Math.floor((x - r.left) / r.width * L.length)));
    scrub.t.style.setProperty('--fx', Math.max(0, Math.min(1, (x - r.left) / r.width)) * L.length - .5); if (L[i] !== scrub.a) { if (scrub.a) feel('tab'); scrub.a = L[i]; L.forEach(k => k.classList.toggle('over', k === L[i])); }
  }, { passive: false });
  const endScrub = e => { const s = scrub; scrub = null; if (!s || !s.on) return; s.t.classList.remove('scrub'); s.t.querySelectorAll('a').forEach(k => k.classList.remove('over')); swallow(300); if (e.type === 'touchend' && s.a) location.hash = s.a.getAttribute('href'); };
  document.addEventListener('touchend', endScrub); document.addEventListener('touchcancel', endScrub);

  /* ---------- volver deslizando desde el borde: lo anima iOS, la app no lo repite ---------- */
  let edge = 0; addEventListener('touchstart', e => { if (e.touches[0].clientX < 28) edge = Date.now(); else edge = 0; }, { passive: true, capture: true });
  /* interruptores: debajo va el de iOS de verdad, que es el que vibra */
  const native = 'switch' in HTMLInputElement.prototype;
  const dress = root => { if (native) root.querySelectorAll('.sw:not(:has(input))').forEach(b => { const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1; i.setAttribute('aria-hidden', 'true'); b.append(i); }); };
  G.Gestos = { dress, edge: () => Date.now() - edge < 1300, drop };
})(window);
