/* MiCentro · nube, rutas, barra inferior y arranque */
(function (G) {
  'use strict';
  const { I } = UI, V = G.Views, A = G.Act;


  const routes = [
    [/^\/(?:panel|inicio|hoy)$/, () => V.panel(), 'panel'], [/^\/correo$/, () => V.correo(), 'correo'], [/^\/limpiar$/, () => V.limpiar(), 'correo'], [/^\/uni$/, () => V.uni(), 'uni'],
    [/^\/tarea\/([\w-]+)$/, m => V.tarea(m[1]), 'uni', true], [/^\/apuntes\/([\w-]+)$/, m => V.apuntes(m[1]), 'uni', true],
    [/^\/cuaderno\/([\w-]+)(?:\/([\w-]+))?$/, m => V.cuaderno(m[1], m[2]), 'uni'], [/^\/leer\/([\w-]+)(?:\/([\w-]+))?$/, m => V.leer(m[1], m[2]), 'uni', true],
    [/^\/notas\/([\w-]+)$/, m => V.notas(m[1]), 'uni'],
    [/^\/estudio$/, () => V.estudio(), 'uni'], [/^\/tarjetas(?:\/([\w-]+))?$/, m => V.tarjetas(m[1]), 'uni', true],
    [/^\/dinero$/, () => V.dinero(), 'dinero'], [/^\/deben$/, () => V.deben(), 'dinero'], [/^\/futuros$/, () => V.futuros(), 'dinero'], [/^\/limites$/, () => V.limites(), 'dinero'],
    [/^\/agenda$/, () => V.agenda(), 'agenda'], [/^\/ajustes$/, () => V.ajustes(), ''], [/^\/memoria$/, () => V.memoria(), ''], [/^\/nube$/, () => V.nube(), ''], [/^\/avisos$/, () => V.avisos(), ''], [/^\/cambios$/, () => V.cambios(), ''],
  ];
  const ICON = { panel: 'home', correo: 'mail', uni: 'cap', dinero: 'wallet', agenda: 'cal' }, SECS = Object.keys(ICON);
  const tabs = () => (Store.s.ui && Store.s.ui.tabs) || SECS;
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

  /* detalles que comparten todas las pantallas: el título va dentro de su tarjeta y las pestañas llevan una marca que se desliza */
  function dress(html) {
    const t = document.createElement('template'); t.innerHTML = html;
    t.content.querySelectorAll('.sec').forEach(h => { const n = h.nextElementSibling; if (!n || !n.matches('.cd.list') || n.matches('.grp')) return; const c = document.createElement('section'); c.className = 'cd bx'; if (h.id) { c.id = h.id; h.removeAttribute('id'); } h.before(c); c.append(h, n); });
    t.content.querySelectorAll('.seg').forEach(s => { const b = [...s.children]; s.style.setProperty('--n', b.length); s.style.setProperty('--i', Math.max(0, b.findIndex(x => x.classList.contains('on')))); });
    if (G.Gestos) Gestos.dress(t.content);
    return t.content;
  }
  const depth = p => (/^\/(leer|tarjetas\/.+)/.test(p) ? 3 : /^\/(cuaderno|tarea|notas|nube|memoria|avisos|cambios|deben|futuros|limites|estudio|tarjetas|apuntes|limpiar)/.test(p) ? 2 : /^\/ajustes/.test(p) ? 1 : 0);

  function render() {
    const path = (location.hash || '#/panel').slice(1);
    let html = '', tab = '', hideTab = false;
    if (Store.roll) Store.roll();
    if (path.startsWith('/tarjetas') && path !== lastPath) V.resetCards();
    for (const [re, fn, t, h] of routes) { const m = path.match(re); if (m) { html = fn(m); tab = t; hideTab = !!h; break; } }
    if (!html) { location.replace('#/panel'); return; }
    const app = document.getElementById('app'), changed = path !== lastPath;
    FX.settle(); const nums = changed ? [] : FX.read(app);
    if (changed) {
      app.replaceChildren(dress(html));
      const v = app.firstElementChild, T = tabs(), a = depth(lastPath), b = depth(path), ia = T.indexOf(document.body.dataset.sec), ib = T.indexOf(tab);
      if (v && !(b < a && G.Gestos && Gestos.edge())) v.classList.add('enter', !lastPath ? 'in' : b > a ? 'fwd' : b < a ? 'bck' : ib > ia ? 'rgt' : 'lft');
    } else {
      const next = dress(html).firstElementChild, cur = app.firstElementChild;
      if (cur && next) { ['enter', 'in', 'fwd', 'bck', 'rgt', 'lft'].forEach(k => cur.classList.contains(k) && next.classList.add(k)); morph(cur, next); } else app.replaceChildren(dress(html));
    }
    const urgent = Store.s.mail.urgent.length;
    let tb = document.querySelector('.tab');
    if (!tb) { tb = document.createElement('nav'); tb.className = 'tab'; tb.setAttribute('aria-label', 'Secciones'); document.body.append(tb); }
    const T = tabs(), key = T.join();
    if (tb.dataset.h !== key) { tb.innerHTML = T.map(k => `<a href="#/${k}" data-t="${k}">${I(ICON[k], 23)}<span>${Ops.TABS[k]}</span></a>`).join(''); tb.dataset.h = key; }
    tb.style.setProperty('--n', T.length); if (tab) tb.style.setProperty('--i', T.indexOf(tab)); tb.classList.toggle('none', !tab);
    tb.querySelectorAll('a').forEach(a => { const k = a.dataset.t, on = k === tab; if (on && !a.classList.contains('on') && lastPath) FX.tab(tb, a); a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); const b = a.querySelector('b'); if (k === 'correo' && urgent) { if (b) b.textContent = urgent; else a.insertAdjacentHTML('beforeend', `<b>${urgent}</b>`); } else if (b) b.remove(); });
    tb.style.display = hideTab ? 'none' : '';
    document.body.classList.toggle('notab', !!hideTab);
    if (changed) { UI.close(); window.scrollTo(0, SECS.includes(path.slice(1)) ? scrolls[path] || 0 : 0); if (G.Voice) Voice.stop(); }
    lastPath = path;
    document.body.dataset.sec = tab || 'ajustes'; document.documentElement.dataset.color = (c => Ops.COLORS && Ops.COLORS[c] ? c : 'blanco')(Store.s.ui && Store.s.ui.color); { const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = getComputedStyle(document.documentElement).getPropertyValue('--he').trim() || '#10295c'; }
    // cabecera compacta con el título grande
    let mini = document.querySelector('.mini'); const lt = app.querySelector('.lt');
    if (!mini) { mini = document.createElement('div'); mini.className = 'mini'; document.body.append(mini); }
    mini.textContent = lt ? lt.textContent : ''; mini.dataset.has = lt ? '1' : ''; { const tp = app.querySelector('.top'); hh = tp ? Math.max(64, tp.offsetHeight - mini.offsetHeight - 26) : 64; } document.body.classList.toggle('dockd', !hideTab && !!app.querySelector('.chatbar')); onScroll();
    if (G.Fondo) Fondo.sync(); if (V.initScrub) V.initScrub();
    if (changed) FX.enter(app); else FX.changed(app, nums);
  }
  let hh = 64;   // a partir de aquí la cabecera grande ya no se ve
  function onScroll() { const m = document.querySelector('.mini'); if (m) m.classList.toggle('on', !!m.dataset.has && window.scrollY > hh); if (lastPath && lastPath === (location.hash || '#/panel').slice(1)) scrolls[lastPath] = window.scrollY; }
  window.addEventListener('scroll', onScroll, { passive: true });
  G.App = { render };

  /* delegación de eventos: data-act="nombre" llama a Act.nombre(el); data-go="#/ruta" navega */
  /* microinteracciones: marca lo que acabas de tocar para que el CSS lo anime, y enciende una luz bajo el dedo */
  const DONE = ['togglePaid', 'futDone', 'noteKnown', 'mineDone'];
  const hit = el => { if (!el.isConnected) return; el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 720); };
  document.addEventListener('touchstart', () => {}, { passive: true });   // sin esto Safari no pinta :active
  document.addEventListener('pointerdown', e => { const el = e.target.closest('.cd.tap,.li.tap,.al-i,.acts>*,.btn,.chip'); if (!el || el.matches('.work,[disabled]')) return; const r = el.getBoundingClientRect(); el.style.setProperty('--px', (e.clientX - r.left).toFixed(0) + 'px'); el.style.setProperty('--py', (e.clientY - r.top).toFixed(0) + 'px'); el.classList.remove('lit'); void el.offsetWidth; el.classList.add('lit'); setTimeout(() => el.classList.remove('lit'), 650); }, { passive: true });
  document.addEventListener('click', e => { const a = e.target.closest('.tab a,.seg button,.chip,.circ,.cb-s'); if (a && !a.dataset.act) hit(a); }, true);
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act],[data-go]'); if (!el) return;
    const act = el.dataset.act;
    if (act && A[act]) {
      if (el.tagName === 'FORM') return;
      if (!e.target.matches('.sw input')) e.preventDefault();
      e.stopPropagation();
      const done = DONE.includes(act) && !el.closest('.on,.done');
      Promise.resolve().then(() => A[act](el)).then(() => { hit(el); if (done) { FX.burst(); Sound.play('done'); } }, err => { hit(el); throw err; }).catch(err => { console.error(err); if (!err || !err.status) UI.toast('Algo ha fallado. Prueba otra vez', 'x', 'var(--red)'); });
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
  const NAMES = { correo: 'Correo', uni: 'Universidad', agenda: 'Agenda', dinero: 'Dinero', tarea: 'Tarea', apuntes: 'Apuntes', accion: 'Envío', manana: 'Briefing', archivo: 'Archivo', notas: 'Notas', limpiar: 'Correo', app: 'App', asistente: 'IA' };
  const GO = { correo: '#/correo', uni: '#/uni', agenda: '#/agenda', tarea: '#/uni', apuntes: '#/uni', notas: '#/uni', limpiar: '#/limpiar', manana: '#/panel', app: '#/cambios' };
  Cloud.on((p, res) => {
    const ok = res && res.ok !== false, n = /^mail\.(un)?trash$/.test(p.label) ? 'Correo' : NAMES[p.agent] || 'Agente';
    if (p.chat && ok) Sound.play('recv');
    render();
    if (V.fileArrived && p.agent === 'archivo' && V.fileArrived(p, res)) return;
    if (p.agent === 'notas' && ok && V.showGrades) V.showGrades();
    if (p.agent === 'manana') return;   // el resumen ya se ve en Inicio
    if (p.agent === 'limpiar' && ok && location.hash === '#/limpiar') return;   // ya lo estás viendo
    if (p.chat && document.getElementById('chat-' + p.chat)) return;   // la respuesta ya se ve en la conversación
    const msg = p.chat ? 'La IA te ha contestado' : ok ? (res.summary || 'Listo') : (res && res.log && res.log[0]) || 'No ha podido terminar';
    const go = p.chat ? V.CHATS[p.chat] : p.agent === 'tarea' && ok && p.ref ? '#/tarea/' + p.ref : p.agent === 'apuntes' && ok && p.ref && (Store.s.notes || []).some(n => n.id === p.ref) ? '#/cuaderno/' + p.ref : GO[p.agent];
    UI.toast(`${n}: ${msg}`, ok ? 'check' : 'x', ok ? 'var(--fin)' : 'var(--red)', go);
  });
  /* se abre en la pestaña que hayas elegido */
  if (!location.hash || (location.hash === '#/panel' && Store.s.ui && Store.s.ui.start)) { try { history.replaceState(null, '', '#/' + ((Store.s.ui && Store.s.ui.start) || 'panel')); } catch (e) {} }
  render();
  Cloud.sync();
  Avisos.start();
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
