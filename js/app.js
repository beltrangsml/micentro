/* MiCentro · nube, rutas, barra inferior y arranque */
(function (G) {
  'use strict';
  const { I } = UI, V = G.Views, A = G.Act;


  const routes = [
    [/^\/panel$/, () => V.panel(), 0],
    [/^\/hoy$/, () => V.hoy(), 1], [/^\/correo$/, () => V.correo(), 2, true], [/^\/uni$/, () => V.uni(), 3],
    [/^\/tarea\/(\w+)$/, m => V.tarea(m[1]), 3, true], [/^\/apuntes\/(\w+)$/, m => V.apuntes(m[1]), 3, true],
    [/^\/estudio$/, () => V.estudio(), 3], [/^\/tarjetas$/, () => V.tarjetas(), 3, true],
    [/^\/dinero$/, () => V.dinero(), 4], [/^\/deben$/, () => V.deben(), 4], [/^\/futuros$/, () => V.futuros(), 4], [/^\/limites$/, () => V.limites(), 4],
    [/^\/agenda$/, () => V.agenda(), 5], [/^\/ajustes$/, () => V.ajustes(), -1], [/^\/memoria$/, () => V.memoria(), -1], [/^\/nube$/, () => V.nube(), -1],
  ];
  const TABS = [['#/panel', 'grid', 'Panel'], ['#/hoy', 'home', 'Hoy'], ['#/correo', 'mail', 'Correo'], ['#/uni', 'cap', 'Uni'], ['#/dinero', 'wallet', 'Dinero'], ['#/agenda', 'cal', 'Agenda']];
  let lastPath = '';

  function render() {
    const path = (location.hash || '#/panel').slice(1);
    let html = '', tab = 0, hideTab = false;
    for (const [re, fn, t, h] of routes) { const m = path.match(re); if (m) { html = fn(m); tab = t; hideTab = !!h; break; } }
    if (!html) { location.replace('#/panel'); return; }
    if (path === '/tarjetas' && lastPath !== '/tarjetas') { V.resetCards(); html = V.tarjetas(); }
    const app = document.getElementById('app');
    const keep = path === lastPath ? window.scrollY : 0;
    app.innerHTML = html;
    const urgent = Store.s.mail.urgent.length;
    let tb = document.querySelector('.tab');
    if (!tb) { tb = document.createElement('nav'); tb.className = 'tab'; tb.setAttribute('aria-label', 'Secciones'); document.body.append(tb); }
    tb.innerHTML = TABS.map(([h, ic, l], i) => `<a href="${h}" class="${i === tab ? 'on' : ''}" ${i === tab ? 'aria-current="page"' : ''}>${I(ic, 24, i === tab ? 2.1 : 1.7)}${l}${i === 2 && urgent ? `<b>${urgent}</b>` : ''}</a>`).join('');
    tb.classList.toggle('hide', hideTab);
    tb.style.display = hideTab ? 'none' : '';
    document.body.classList.toggle('notab', !!hideTab);
    if (path !== lastPath) { window.scrollTo(0, 0); if (G.Voice) Voice.stop(); } else window.scrollTo(0, keep);
    const changed = path !== lastPath;
    lastPath = path;
    document.body.dataset.sec = ['panel', 'hoy', 'correo', 'uni', 'dinero', 'agenda'][tab] || 'ajustes';
    // cabecera compacta con el título grande
    let mini = document.querySelector('.mini'); const lt = app.querySelector('.lt');
    if (!mini) { mini = document.createElement('div'); mini.className = 'mini'; document.body.append(mini); }
    mini.textContent = lt ? lt.textContent : ''; mini.dataset.has = lt ? '1' : ''; onScroll();
    if (V.initScrub) V.initScrub();
    if (changed) countUp(app);
    document.title = 'MiCentro';
  }
  function onScroll() { const m = document.querySelector('.mini'); if (m) m.classList.toggle('on', !!m.dataset.has && window.scrollY > 70); }
  window.addEventListener('scroll', onScroll, { passive: true });
  function countUp(root) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    root.querySelectorAll('[data-count]').forEach(el => {
      const to = +el.dataset.count, big = el.dataset.fmt === 'big', t0 = performance.now(), dur = 900;
      const paint = v => { if (big) { const [e, c] = Core.money(v).split(','); el.innerHTML = e + '<span style="font-size:28px;color:#aeaeb2">,' + c + '</span>'; } else el.textContent = Core.money(v); };
      const step = t => { const k = Math.min(1, (t - t0) / dur), ease = 1 - Math.pow(1 - k, 4); paint(to * ease); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  }
  G.App = { render };

  /* delegación de eventos: data-act="nombre" llama a Act.nombre(el); data-go="#/ruta" navega */
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act],[data-go]'); if (!el) return;
    const act = el.dataset.act;
    if (act && A[act]) {
      if (el.tagName === 'FORM') return;
      e.preventDefault(); e.stopPropagation();
      Promise.resolve(A[act](el)).catch(err => console.error(err));
      return;
    }
    if (el.dataset.go) { e.preventDefault(); location.hash = el.dataset.go; }
  });
  document.addEventListener('submit', e => {
    const f = e.target.closest('form[data-act]'); if (!f) return;
    e.preventDefault(); A[f.dataset.act] && A[f.dataset.act](f);
  });
  window.addEventListener('hashchange', render);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });

  /* resultados de la nube: se fusionan solos y te avisa */
  const NAMES = { correo: 'Correo', uni: 'Universidad', agenda: 'Agenda', dinero: 'Dinero', tarea: 'Tarea', apuntes: 'Apuntes', accion: 'Envío', manana: 'Briefing' };
  Cloud.on((p, res) => {
    const ok = res && res.ok !== false, n = NAMES[p.agent] || 'Agente';
    UI.toast(ok ? `${n}: ${res.summary || 'listo'}` : `${n}: ${(res && res.log && res.log[0]) || 'no ha podido terminar'}`, ok ? 'spark' : 'x', ok ? 'var(--uni)' : 'var(--red)');
    render();
  });
  render();
  Cloud.sync();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) Cloud.sync(); else autoBackup(30); });
  /* copia automática en tu buzón privado: al salir de la app (cada 30 min como mucho) y al abrirla si hace más de 6 h */
  function autoBackup(min) { const s = Store.s; if (!Cloud.ready() || s.demo) return; if (s.backupAt && Date.now() - new Date(s.backupAt) < min * 60e3) return; Cloud.backup().catch(() => {}); }
  setTimeout(() => autoBackup(360), 4000);
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
      reg.update();
      document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update(); });
    }).catch(() => {});
    /* cuando llega una versión nueva, se recarga sola una vez */
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloaded) { reloaded = true; location.reload(); } });
  }
})(window);
