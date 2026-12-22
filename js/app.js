/* MiCentro · nube, rutas, barra inferior y arranque */
(function (G) {
  'use strict';
  const { I } = UI, V = G.Views, A = G.Act;


  const routes = [
    [/^\/(?:panel|inicio|hoy)$/, () => V.panel(), 0], [/^\/correo$/, () => V.correo(), 1], [/^\/limpiar$/, () => V.limpiar(), 1], [/^\/uni$/, () => V.uni(), 2],
    [/^\/tarea\/([\w-]+)$/, m => V.tarea(m[1]), 2, true], [/^\/apuntes\/([\w-]+)$/, m => V.apuntes(m[1]), 2, true],
    [/^\/notas\/([\w-]+)$/, m => V.notas(m[1]), 2],
    [/^\/estudio$/, () => V.estudio(), 2], [/^\/tarjetas$/, () => V.tarjetas(), 2, true],
    [/^\/dinero$/, () => V.dinero(), 3], [/^\/deben$/, () => V.deben(), 3], [/^\/futuros$/, () => V.futuros(), 3], [/^\/limites$/, () => V.limites(), 3],
    [/^\/agenda$/, () => V.agenda(), 4], [/^\/ajustes$/, () => V.ajustes(), -1], [/^\/memoria$/, () => V.memoria(), -1], [/^\/nube$/, () => V.nube(), -1],
  ];
  const TABS = [['#/panel', 'home', 'Inicio'], ['#/correo', 'mail', 'Correo'], ['#/uni', 'cap', 'Uni'], ['#/dinero', 'wallet', 'Dinero'], ['#/agenda', 'cal', 'Agenda']];
  const SECS = ['panel', 'correo', 'uni', 'dinero', 'agenda'];
  let lastPath = '';
  const scrolls = {};   // cada pantalla recuerda por dónde ibas

  /* Actualiza solo lo que cambia. Así, cuando llega algo de la nube, no parpadea la
     pantalla, ni se borra lo que escribes, ni se cierra lo que tienes abierto. */
  function morph(a, b) {
    if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName || (a.id || '') !== (b.id || '')) { a.replaceWith(b); return; }
    if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
    if (a.isEqualNode(b)) return;
    if (a.dataset.key !== b.dataset.key) { a.replaceWith(b); return; }
    if (a.classList.contains('orig') && a.classList.contains('on')) return;
    if (a.nodeName === 'IFRAME') return;
    for (const { name } of [...a.attributes]) if (!b.hasAttribute(name) && name !== 'open') a.removeAttribute(name);
    for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
    if (a.nodeName === 'INPUT' || a.nodeName === 'TEXTAREA') return;
    const x = [...a.childNodes], y = [...b.childNodes];
    y.forEach((n, i) => (x[i] ? morph(x[i], n) : a.append(n)));
    x.slice(y.length).forEach(n => n.remove());
  }

  function render() {
    const path = (location.hash || '#/panel').slice(1);
    let html = '', tab = 0, hideTab = false;
    if (Store.roll) Store.roll();
    if (path === '/tarjetas' && lastPath !== '/tarjetas') V.resetCards();
    for (const [re, fn, t, h] of routes) { const m = path.match(re); if (m) { html = fn(m); tab = t; hideTab = !!h; break; } }
    if (!html) { location.replace('#/panel'); return; }
    const app = document.getElementById('app'), changed = path !== lastPath;
    if (changed) {
      app.innerHTML = html;
      if (app.firstElementChild) app.firstElementChild.classList.add('enter');
    } else {
      const t = document.createElement('template'); t.innerHTML = html;
      const cur = app.firstElementChild, next = t.content.firstElementChild;
      if (cur && next) { if (cur.classList.contains('enter')) next.classList.add('enter'); morph(cur, next); } else app.innerHTML = html;
    }
    const urgent = Store.s.mail.urgent.length;
    let tb = document.querySelector('.tab');
    if (!tb) { tb = document.createElement('nav'); tb.className = 'tab'; tb.setAttribute('aria-label', 'Secciones'); document.body.append(tb); }
    const tabs = TABS.map(([h, ic, l], i) => `<a href="${h}" class="${i === tab ? 'on' : ''}" ${i === tab ? 'aria-current="page"' : ''}>${I(ic, 24, i === tab ? 2.1 : 1.7)}<span>${l}</span>${i === 1 && urgent ? `<b>${urgent}</b>` : ''}</a>`).join('');
    if (tb.dataset.h !== tabs) { tb.innerHTML = tabs; tb.dataset.h = tabs; }
    tb.style.display = hideTab ? 'none' : '';
    document.body.classList.toggle('notab', !!hideTab);
    if (changed) { UI.close(); window.scrollTo(0, SECS.includes(path.slice(1)) ? scrolls[path] || 0 : 0); if (G.Voice) Voice.stop(); }
    lastPath = path;
    document.body.dataset.sec = SECS[tab] || 'ajustes';
    // cabecera compacta con el título grande
    let mini = document.querySelector('.mini'); const lt = app.querySelector('.lt');
    if (!mini) { mini = document.createElement('div'); mini.className = 'mini'; document.body.append(mini); }
    mini.textContent = lt ? lt.textContent : ''; mini.dataset.has = lt ? '1' : ''; onScroll();
    if (V.initScrub) V.initScrub();
    if (changed) countUp(app);
  }
  function onScroll() { const m = document.querySelector('.mini'); if (m) m.classList.toggle('on', !!m.dataset.has && window.scrollY > 64); if (lastPath && lastPath === (location.hash || '#/panel').slice(1)) scrolls[lastPath] = window.scrollY; }
  window.addEventListener('scroll', onScroll, { passive: true });
  function countUp(root) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    root.querySelectorAll('[data-count]').forEach(el => {
      const to = +el.dataset.count, big = el.dataset.fmt === 'big', t0 = performance.now(), dur = 900;
      const paint = v => { if (big) { const [e, c] = Core.money(v).split(','); el.innerHTML = e + '<small>,' + c + '</small>'; } else el.textContent = Core.money(v); };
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
      Promise.resolve().then(() => A[act](el)).catch(err => { console.error(err); if (!err || !err.status) UI.toast('Algo ha fallado. Prueba otra vez', 'x', 'var(--red)'); });
      return;
    }
    if (el.dataset.go) { e.preventDefault(); location.hash = el.dataset.go; }
  });
  document.addEventListener('submit', e => {
    const f = e.target.closest('form[data-act]'); if (!f) return;
    e.preventDefault(); if (A[f.dataset.act]) Promise.resolve(A[f.dataset.act](f)).catch(err => { console.error(err); UI.toast('Algo ha fallado. Prueba otra vez', 'x', 'var(--red)'); });
  });
  window.addEventListener('hashchange', render);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });

  /* resultados de la nube: se fusionan solos y te avisa */
  const NAMES = { correo: 'Correo', uni: 'Universidad', agenda: 'Agenda', dinero: 'Dinero', tarea: 'Tarea', apuntes: 'Apuntes', accion: 'Envío', manana: 'Briefing', archivo: 'Archivo', notas: 'Notas', limpiar: 'Correo' };
  const GO = { correo: '#/correo', uni: '#/uni', agenda: '#/agenda', tarea: '#/uni', apuntes: '#/uni', notas: '#/uni', limpiar: '#/limpiar', manana: '#/panel' };
  Cloud.on((p, res) => {
    const ok = res && res.ok !== false, n = /^mail\.(un)?trash$/.test(p.label) ? 'Correo' : NAMES[p.agent] || 'Agente';
    render();
    if (V.fileArrived && p.agent === 'archivo' && V.fileArrived(p, res)) return;
    if (p.agent === 'notas' && ok && V.showGrades) V.showGrades();
    if (p.agent === 'manana') return;   // el resumen ya se ve en Inicio
    if (p.agent === 'limpiar' && ok && location.hash === '#/limpiar') return;   // ya lo estás viendo
    if (p.chat && document.getElementById('chat-' + p.chat)) return;   // la respuesta ya se ve en la conversación
    const msg = p.chat ? 'La IA te ha contestado' : ok ? (res.summary || 'Listo') : (res && res.log && res.log[0]) || 'No ha podido terminar';
    const go = p.chat ? { mail: '#/correo', uni: '#/uni', cal: '#/agenda' }[p.chat] : p.agent === 'tarea' && ok && p.ref ? '#/tarea/' + p.ref : p.agent === 'apuntes' && ok && p.ref ? '#/apuntes/' + p.ref : GO[p.agent];
    UI.toast(`${n}: ${msg}`, ok ? 'check' : 'x', ok ? 'var(--fin)' : 'var(--red)', go);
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
