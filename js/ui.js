/* MiCentro · iconos y piezas de interfaz (hoja inferior, aviso, agente) */
(function (G) {
  'use strict';
  const P = {dots:'M5.5 12h.01 M12 12h.01 M18.5 12h.01',trend:'M3.5 16.5 9.500 10.500l3.500 3.500 7-7.500 M15.5 6.500H20v4.500',fall:'M3.5 7.500 9.500 13.500l3.500-3.500 7 7.500 M15.500 17.500H20V13',undo:'M8.500 5 4 9.500 8.500 14 M4 9.500h10a5.500 5.500 0 0 1 0 11h-3',chart:'M4 20h16 M7 16v-5 M12 16V6 M17 16v-8',flag:'M12 4 21 19.500H3z M12 10v4 M12 17v.01',search:'M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13z M15.5 15.5 20.5 20.5',eye:'M2.5 12c2.5-4.5 5.7-6.7 9.5-6.7s7 2.2 9.5 6.7c-2.5 4.5-5.7 6.7-9.5 6.7S5 16.500 2.500 12z M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6z',stop:'M7 7h10v10H7z',grid:'M4 4h6.5v6.5H4z M13.5 4H20v6.5h-6.5z M4 13.5h6.5V20H4z M13.5 13.5H20V20h-6.5z',home:'M3.5 10.5 12 4l8.5 6.5V20a1 1 0 0 1-1 1H15v-6H9v6H4.5a1 1 0 0 1-1-1z',mail:'M3 6.5A1.5 1.5 0 0 1 4.5 5h15A1.5 1.5 0 0 1 21 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z M3.5 7l8.5 6 8.5-6',cap:'M2 9.5 12 5l10 4.5-10 4.5z M6 11.5V16c3.5 2.5 8.5 2.5 12 0v-4.5 M22 9.5V14',wallet:'M4 7.5h14.5A2.5 2.5 0 0 1 21 10v7.5a2.5 2.5 0 0 1-2.5 2.5h-13A1.5 1.5 0 0 1 4 18.5V6a2 2 0 0 1 2-2h10v3.5 M16.5 14h1.5',cal:'M4.5 5.5h15a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1v-13a1 1 0 0 1 1-1z M3.5 10h17 M8 3.5v4 M16 3.5v4',spark:'M12 3.5l1.9 5.6 5.6 1.9-5.6 1.9-1.9 5.6-1.9-5.6-5.6-1.9 5.6-1.9z M19 3v3 M17.5 4.5h3',check:'M5 12.5l4.5 4.5L19 7',send:'M4 11.5 20 4l-7.5 16-2.5-6.5z M10 13.5 20 4',mic:'M12 3.5a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0v-5a3 3 0 0 1 3-3z M5.5 11a6.5 6.5 0 0 0 13 0 M12 17.5V21',chev:'M9 5.5l6.5 6.5L9 18.5',back:'M15 5l-7 7 7 7',bell:'M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z M10 20.5h4',lock:'M6.5 10.5h11a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1z M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5',power:'M12 3.5v8 M7 6.8a7 7 0 1 0 10 0',doc:'M6.5 3.5H14l4.5 4.5v12a.5.5 0 0 1-.5.5H6.5a.5.5 0 0 1-.5-.5V4a.5.5 0 0 1 .5-.5z M13.5 3.5V8.5h5 M9 13h6 M9 16.5h4',plus:'M12 5v14 M5 12h14',up:'M12 19V5 M6 11l6-6 6 6',down:'M12 5v14 M6 13l6 6 6-6',clock:'M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17z M12 7.5V12l3 2',play:'M7 4.5v15l12.5-7.5z',gear:'M12 8.8a3.2 3.2 0 1 1 0 6.4 3.2 3.2 0 0 1 0-6.4z M12 2.8v2.4 M12 18.8v2.4 M2.8 12h2.4 M18.8 12h2.4 M5.5 5.5l1.7 1.7 M16.8 16.8l1.7 1.7 M5.5 18.5l1.7-1.7 M16.8 7.2l1.7-1.7',tray:'M3.5 13.5 6 5.5h12l2.5 8v5a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1z M3.5 13.5H9l1 2h4l1-2h5.5',slides:'M3.5 4.5h17v11h-17z M12 15.5V20 M8 20h8',pen:'M15.5 4.5l4 4L9 19l-5 1 1-5z',list:'M9 6.5h11 M9 12h11 M9 17.5h11 M4.5 6.5h.01 M4.5 12h.01 M4.5 17.5h.01',cards:'M7 6.5h12.5v11H7z M4.5 9v10.5h12',head:'M4 15v-3a8 8 0 0 1 16 0v3 M4 14.5h3v5H4z M17 14.5h3v5h-3z',share:'M12 3.5v11 M7.5 8 12 3.5 16.5 8 M5.5 12v7.5h13V12',refresh:'M19.5 6.5v5h-5 M4.5 17.5v-5h5 M18.5 11.5A7 7 0 0 0 6 8 M5.5 12.5A7 7 0 0 0 18 16',map:'M9 4.5 3.5 6.5v13L9 17.5l6 2 5.5-2v-13L15 6.5z M9 4.5v13 M15 6.5v13',x:'M6 6l12 12 M18 6 6 18',trash:'M4.5 7h15 M9.5 7V4.5h5V7 M6.5 7l1 13h9l1-13 M10 11v5.5 M14 11v5.5',user:'M12 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8z M4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6',cloud:'M7 18.5a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 10a4.3 4.3 0 0 1-.5 8.5z',train:'M7 3.5h10a2 2 0 0 1 2 2v9a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-9a2 2 0 0 1 2-2z M5 10.5h14 M9 14.5h.01 M15 14.5h.01 M8.5 17.5 6.5 21 M15.5 17.5l2 3.5',euro:'M17.5 6.5A6.5 6.5 0 1 0 17.5 17.5 M4.5 10.5h9 M4.5 13.5h9',repeat:'M17 3.5l3 3-3 3 M4 11.5v-1a4 4 0 0 1 4-4h12 M7 20.5l-3-3 3-3 M20 12.5v1a4 4 0 0 1-4 4H4',bag:'M5.5 8h13l-1 12.5h-11z M9 8V6.5a3 3 0 0 1 6 0V8',edit:'M4 20h4L19 9l-4-4L4 16z M13.5 6.5l4 4',note:'M9 18V6l10.5-2v12 M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z M19.5 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z',calplus:'M4.5 5.5h15a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1v-13a1 1 0 0 1 1-1z M3.5 10h17 M8 3.5v4 M16 3.5v4 M12 13v5 M9.5 15.5h5'};
  const I = (n, s = 20, w = 1.8) => `<svg class="svg" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${(P[n] || P.doc).split(' M').map((d, i) => `<path d="${i ? 'M' + d : d}"/>`).join('')}</svg>`;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* suaviza cualquier color guardado (asignaturas, categorías) para que todos convivan; conserva el tono */
  const soft = c => {
    const m = /^#([0-9a-f]{6})$/i.exec(c || ''); if (!m) return c;
    const [r, g, b] = [0, 2, 4].map(i => parseInt(m[1].substr(i, 2), 16) / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    if (d < .08) return 'var(--g)';
    const h = (mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
    return `hsl(${Math.round(h)} var(--ss) var(--sl))`;
  };

  /* hoja inferior: UI.sheet(html, {onOpen}) -> devuelve {el, close} */
  let current = null;
  function sheet(html, opts = {}) {
    close();
    const scrim = document.createElement('div'); scrim.className = 'scrim';
    const el = document.createElement('div'); el.className = 'sheet'; el.setAttribute('role', 'dialog');
    el.innerHTML = '<div class="grab"></div>' + html;
    document.body.append(scrim, el);
    requestAnimationFrame(() => { scrim.classList.add('on'); el.classList.add('on', 'pop'); setTimeout(() => el.classList.remove('pop'), 900); });
    scrim.onclick = () => close();
    document.documentElement.classList.add('lock-scroll');
    drag(el); segs(el); el.addEventListener('click', () => requestAnimationFrame(() => segs(el)));
    current = { el, scrim, onClose: opts.onClose };
    opts.onOpen && opts.onOpen(el);
    return { el, close };
  }
  /* coloca la pastilla de los selectores en la opción elegida */
  const segs = el => el.querySelectorAll('.seg').forEach(s => { const b = [...s.children]; s.style.setProperty('--n', b.length); s.style.setProperty('--i', Math.max(0, b.findIndex(x => x.classList.contains('on')))); });
  /* se cierra arrastrando hacia abajo, como en el iPhone */
  function drag(el) {
    let y0 = null, dy = 0, t0 = 0;
    el.addEventListener('touchstart', e => { const head = e.target.closest('.grab,.sh-h'); if (el.scrollTop > 0 && !head) return; if (e.target.closest('input,textarea,select,iframe,.vw')) return; y0 = e.touches[0].clientY; dy = 0; t0 = Date.now(); }, { passive: true });
    el.addEventListener('touchmove', e => { if (y0 === null) return; dy = e.touches[0].clientY - y0; if (dy > 6 && el.scrollTop <= 0) { el.style.transition = 'none'; el.style.transform = `translateY(${dy}px)`; } }, { passive: true });
    const end = () => { if (y0 === null) return; y0 = null; el.style.transition = ''; if (dy > 110 || (dy > 40 && dy / (Date.now() - t0) > .6)) close(); else el.style.transform = ''; };
    el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  function close() {
    if (!current) return;
    const { el, scrim, onClose } = current; current = null;
    el.style.transform = ''; document.documentElement.classList.remove('lock-scroll');
    el.classList.remove('on'); scrim.classList.remove('on');
    setTimeout(() => { el.remove(); scrim.remove(); }, 380);
    onClose && onClose();
  }

  let tt;
  function toast(msg, icon = 'check', color = 'var(--fin)', go = '') {
    let t = document.querySelector('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
    t.innerHTML = `<span style="color:${color}">${I(icon, 17, 2.2)}</span><span class="tx">${esc(msg)}</span>`;
    t.onclick = () => { t.classList.remove('on'); if (go) location.hash = go; };
    requestAnimationFrame(() => t.classList.add('on'));
    if (/--red\)/.test(color) && G.Sound) G.Sound.play('no');
    clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), Math.min(7000, 2200 + msg.length * 45));
  }

  /* Muestra un agente trabajando paso a paso. steps: [texto...]; devuelve una promesa */
  function runSteps(title, color, steps, sub = '') {
    return new Promise(res => {
      const { el } = sheet(`<div class="sh-h" style="--c:${color}"><span class="pulse"></span><div><b>${esc(title)}</b><span class="mu sm">${esc(sub)}</span></div></div>
        <div class="steps" style="--c:${color}">${steps.map(s => `<div class="step"><span class="k">${I('check', 13, 3)}</span>${esc(s)}</div>`).join('')}</div>`);
      const els = [...el.querySelectorAll('.step')];
      let i = 0;
      const tick = () => {
        if (i > 0) { els[i - 1].classList.remove('run'); els[i - 1].classList.add('ok'); }
        if (i < els.length) { els[i].classList.add('run'); i++; setTimeout(tick, 650 + Math.random() * 450); }
        else setTimeout(() => { close(); res(); }, 450);
      };
      setTimeout(tick, 250);
    });
  }

  function confirmSheet({ icon = 'send', color = 'var(--mail)', title, sub = '', quote = '', note = '', ok = 'Confirmar', danger = false }) {
    return new Promise(res => {
      let done = false;
      const { el } = sheet(`<div class="sh-h"><span class="ico" style="--c:${color};width:52px;height:52px;border-radius:16px">${I(icon, 24)}</span><div><b>${esc(title)}</b><span class="mu sm">${esc(sub)}</span></div></div>
        ${quote ? `<div class="quote" style="--c:${color}">${esc(quote)}</div>` : ''}
        ${note ? `<div class="row mu sm" style="margin-bottom:18px">${I('lock', 15)}${esc(note)}</div>` : ''}
        <button class="btn full ${danger ? 'red' : 'pri'}" data-ok>${I(icon, 18)}${esc(ok)}</button>
        <button class="btn full" data-no style="margin-top:10px;height:48px;font-size:15.5px">Cancelar</button>`, { onClose: () => { if (!done) res(false); } });
      el.querySelector('[data-ok]').onclick = () => { done = true; close(); res(true); };
      el.querySelector('[data-no]').onclick = () => { done = true; close(); res(false); };
    });
  }

  /* WebKit no manda el toque a una fila si no sabe que se puede pulsar: se lo decimos a todas, también a las que lleguen luego */
  const ROW = '[data-act]:not(button,a,form,input,select,textarea,label,[role]),[data-go]:not(button,a,[role])';
  const noop = () => {}, tag = e => { e.setAttribute('role', 'button'); e.addEventListener('click', noop); };   // lo que cuenta para WebKit es que tenga un manejador propio
  const mark = r => { if (r.nodeType !== 1) return; if (r.matches(ROW)) tag(r); r.querySelectorAll(ROW).forEach(tag); };
  if (document.body) { mark(document.body); new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(mark))).observe(document.body, { childList: true, subtree: true }); }

  G.UI = { I, esc, soft, sheet, close, toast, runSteps, confirmSheet };
})(window);
