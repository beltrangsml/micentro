/* MiCentro · archivos de las asignaturas: lista por asignatura y módulo, buscador, visor
   dentro de la app (PDF, Word, PowerPoint, Excel, imágenes) y preguntar a la IA por un archivo. */
(function (G) {
  'use strict';
  const { I, esc } = UI, C = Core, V = G.Views, A = G.Act;
  const S = () => Store.s;
  const KIND = { PDF: ['PDF', '#e5484d'], Word: ['W', '#3b7de9'], PowerPoint: ['P', '#e2632f'], Excel: ['X', '#2a9d5c'], Imagen: ['IMG', '#8a63d2'], Vídeo: ['VID', '#c2459a'], Audio: ['AUD', '#c2459a'], Página: ['Pág', '#5b6472'], Enlace: ['URL', '#5b6472'], ZIP: ['ZIP', '#5b6472'], Diapositivas: ['P', '#e2632f'] };
  const VER = ['PDF', 'Word', 'PowerPoint', 'Excel', 'Imagen', 'Página', 'Texto', 'Diapositivas', 'JFIF'];
  const badge = m => { const k = KIND[m.kind] || [String(m.kind || '?').slice(0, 4), '#5b6472']; return `<span class="kb s" style="--k:${k[1]}">${esc(k[0])}</span>`; };
  const find = id => S().materials.find(m => m.id === id);
  const mb = n => (n > 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : n > 0 ? Math.max(1, Math.round(n / 1024)) + ' KB' : '');
  const clean = t => String(t || '').replace(/\.(pdf|docx?|pptx?|xlsx?|jpe?g|png|jfif)$/i, '').replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
  const nice = t => C.calm(clean(t));
  const strip = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  let query = '';
  const opened = new Set();

  const row = (m, where) => `<button class="li tap fl" data-act="fileSheet" data-id="${esc(m.id)}" data-key="${esc(m.id)}">${badge(m)}<span class="t"><b>${esc(nice(m.title))}</b><span>${esc([where, m.date && C.dayMonth(m.date), m.pages ? m.pages + ' págs' : mb(m.size)].filter(Boolean).join(' · '))}</span></span>${m.bringing || m.working ? '<span class="spin"></span>' : m.locked ? `<span class="mu">${I('lock', 15)}</span>` : m.notes ? '<span class="pill p-g">Apuntes</span>' : m.isNew ? '<span class="pill p-w">Nuevo</span>' : `<span class="ch">${I('chev', 15)}</span>`}</button>`;
  V.fileRow = row;

  /* fuera las portadas de los cursos: no son material */
  V.usable = () => S().materials.filter(m => m.place !== 'course_image');
  V.files = subject => {
    const s = S(), all = V.usable();
    if (!all.length) return `<div class="cd empty">${I('doc', 28)}<b>Aún no he leído tus archivos</b>Toca actualizar y recorro todas tus asignaturas.<div><button class="btn w" data-act="refresh" data-k="uni">Leer mis asignaturas</button></div></div>`;
    const search = `<label class="search">${I('search', 17)}<input type="search" placeholder="Buscar en ${all.length} archivos" value="${esc(query)}" data-live="fileQuery" autocomplete="off" aria-label="Buscar archivos"></label>`;
    if (query) {
      const w = strip(query).split(/\s+/).filter(Boolean), r = all.filter(m => { const t = strip(m.title + ' ' + m.place + ' ' + V.subj(m.subject).name); return w.every(x => t.includes(x)); });
      return search + (r.length ? `<div class="cd list">${r.slice(0, 60).map(m => row(m, V.subj(m.subject).name)).join('')}</div>${r.length > 60 ? `<p class="note">Hay ${r.length}. Escribe algo más para afinar.</p>` : ''}` : `<div class="cd empty">${I('search', 26)}<b>Nada con «${esc(query)}»</b>Prueba con otra palabra del título o del módulo.</div>`);
    }
    if (subject === 'all') {
      const nw = all.filter(m => m.isNew).slice(0, 6);
      return `${search}${nw.length ? `<div class="sec">Nuevos</div><div class="cd list">${nw.map(m => row(m, V.subj(m.subject).name)).join('')}</div>` : ''}
        <div class="sec">Por asignatura</div><div class="cd list">${s.subjects.map(x => { const j = V.subj(x.id), l = all.filter(m => m.subject === x.id); return `<button class="li tap" data-act="uniSubj" data-v="${esc(x.id)}" data-key="${esc(x.id)}"><i class="vbar" style="background:${j.color}"></i><span class="t"><b>${esc(j.name)}</b><span>${l.length ? l.length + ' archivo' + (l.length > 1 ? 's' : '') : 'El profesor no comparte archivos'}</span></span><span class="ch">${I('chev', 15)}</span></button>`; }).join('')}</div>`;
    }
    const list = all.filter(m => m.subject === subject), g = new Map();
    list.forEach(m => { const k = m.place || 'Archivos'; g.set(k, (g.get(k) || []).concat(m)); });
    if (!list.length) return `<div class="cd empty">${I('lock', 26)}<b>Sin archivos a la vista</b>En esta asignatura el profesor no ha compartido ninguno en Canvas.</div>`;
    const one = g.size <= 2 || list.length <= 8;
    return search + [...g].sort((a, b) => a[0].localeCompare(b[0], 'es', { numeric: true })).map(([k, l]) => { const key = subject + '|' + k, on = one || opened.has(key);
      return `<section class="cd list grp${on ? ' on' : ''}" data-key="${esc(key)}"><button class="grp-h" data-act="fileGroup" data-g="${esc(key)}" aria-expanded="${on}"><b>${esc(C.calm(k))}</b><span class="mu">${l.length}</span>${one ? '' : `<span class="ch">${I('chev', 15)}</span>`}</button>${on ? l.sort((a, b) => a.title.localeCompare(b.title, 'es', { numeric: true })).map(m => row(m, '')).join('') : ''}</section>`; }).join('');
  };
  A.fileGroup = el => { const k = el.dataset.g; opened.has(k) ? opened.delete(k) : opened.add(k); App.render(); };
  let tq; document.addEventListener('input', e => { if (e.target.dataset.live !== 'fileQuery') return; clearTimeout(tq); const v = e.target.value; tq = setTimeout(() => { query = v.trim(); App.render(); }, 140); });
  V.fileReset = () => { query = ''; };

  /* ficha del archivo */
  A.fileSheet = el => {
    const m = find(el.dataset.id); if (!m) return UI.toast('Ese archivo ya no está en Canvas', 'x', 'var(--g)');
    const see = VER.includes(m.kind), link = m.kind === 'Enlace', real = m.url && /^https:\/\//.test(m.url);
    const { el: sh } = UI.sheet(`<div class="sh-h">${badge(m)}<div><b class="fn">${esc(nice(m.title))}</b><span class="mu sm">${esc([V.subj(m.subject).name, C.calm(m.place), mb(m.size)].filter(Boolean).join(' · '))}</span></div></div>
      ${m.locked ? `<p class="note" style="text-align:left;margin:0 0 14px">${I('lock', 14)} El profesor lo tiene bloqueado ahora mismo. Puede que Canvas no deje abrirlo.</p>` : ''}
      ${see ? `<button class="btn full pri" data-k="see">${I('eye', 18)}Ver</button>` : link && real ? `<a class="btn full pri" href="${esc(m.url)}" target="_blank" rel="noopener">${I('share', 17)}Abrir el enlace</a>` : ''}
      <div class="acts">${see ? `<button data-k="ask">${I('spark', 19)}Preguntar a la IA</button><button data-k="notes">${I('pen', 19)}${m.notesPath ? 'Ver resumen' : 'Pedir apuntes'}</button>` : ''}${m.path && m.kind !== 'Página' ? `<button data-k="share">${I('share', 19)}Abrir en otra app</button>` : ''}${real && !link ? `<a href="${esc(m.url)}" target="_blank" rel="noopener">${I('cap', 19)}Abrir en Canvas</a>` : ''}</div>`);
    const on = (k, f) => { const b = sh.querySelector(`[data-k=${k}]`); if (b) b.onclick = f; };
    on('see', () => { UI.close(); V.viewFile(m.id); });
    on('ask', () => { UI.close(); V.askAbout(m); });
    on('share', () => V.openFile({ name: m.title, path: m.path, kind: m.ext }));
    on('notes', () => { UI.close(); if (m.notesPath) location.hash = '#/apuntes/' + m.id; else setTimeout(() => A.makeNotes({ dataset: { id: m.id } }), 380); });
  };

  /* ---------- visor ---------- */
  let vw = null;
  const cache = new Map();
  function shell(title) {
    closeView();
    const el = document.createElement('div'); el.className = 'vw'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', title);
    el.innerHTML = `<header><button class="circ" data-x aria-label="Cerrar">${I('x', 18)}</button><b>${esc(nice(title))}</b><button class="circ" data-sh aria-label="Abrir en otra app" hidden>${I('share', 17)}</button></header><div class="vw-b"></div>`;
    document.body.append(el); document.documentElement.classList.add('lock-scroll');
    requestAnimationFrame(() => el.classList.add('on'));
    el.querySelector('[data-x]').onclick = closeView;
    vw = { el, body: el.querySelector('.vw-b'), off: [] };
    return vw;
  }
  V.shell = shell;
  function closeView() { if (!vw) return; const v = vw; vw = null; v.off.forEach(f => f()); v.el.classList.remove('on'); document.documentElement.classList.remove('lock-scroll'); setTimeout(() => v.el.remove(), 260); }
  V.closeView = closeView;
  window.addEventListener('hashchange', closeView);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeView(); });
  const wait = (v, t, s) => { v.body.innerHTML = `<div class="vw-w"><span class="spin l"></span><b>${esc(t)}</b><span class="mu">${esc(s)}</span></div>`; };
  const fail = (v, t, m) => { v.body.innerHTML = `<div class="vw-w">${I('x', 30)}<b>No se ha podido abrir</b><span class="mu">${esc(t)}</span>${m && m.url ? `<a class="btn w" href="${esc(m.url)}" target="_blank" rel="noopener">Abrir en Canvas</a>` : ''}</div>`; };

  V.viewFile = async id => {
    const m = find(id); if (!m) return;
    const v = shell(m.title); v.id = id;
    if (!G.Cloud.ready()) return fail(v, 'En modo demostración no hay archivos reales.');
    if (!m.path) {
      wait(v, 'Trayendo el archivo de Canvas', 'La primera vez tarda cerca de un minuto. Puedes cerrar: te aviso cuando esté.');
      try { await G.Cloud.request('archivo', { material: id, courseId: m.courseId || +m.subject, label: nice(m.title) }); Store.update(s => { const x = s.materials.find(k => k.id === id); if (x) x.bringing = true; }); App.render(); }
      catch (e) { if (vw === v) fail(v, 'No llego a la nube. Comprueba la conexión.', m); }
      return;
    }
    show(v, m);
  };
  /* llega de la nube: si el visor sigue abierto lo pinta; devuelve true si no hace falta avisar */
  V.fileArrived = (p, res) => {
    const m = find(p.ref), ok = res && res.ok !== false && m && m.path;
    if (vw && vw.id === p.ref) { ok ? show(vw, m) : fail(vw, (res && res.log && res.log[0]) || 'Canvas no ha dejado descargarlo.', m); return true; }
    if (ok) { UI.toast(`Ya tienes «${nice(m.title)}»`, 'check', 'var(--fin)'); return true; }
    return false;
  };
  async function get(path) { if (cache.has(path)) return cache.get(path); const b = await G.Cloud.blob(path); if (b) { cache.set(path, b); if (cache.size > 4) cache.delete(cache.keys().next().value); } return b; }
  async function show(v, m) {
    wait(v, 'Abriendo', nice(m.title));
    const share = v.el.querySelector('[data-sh]'); share.hidden = m.kind === 'Página'; share.onclick = () => V.openFile({ name: m.title, path: m.path, kind: m.ext });
    try {
      if (m.kind === 'PDF') { const b = await get(m.path); if (vw !== v) return; if (!b) throw new Error('Ya no está en tu buzón.'); return await pdf(v, b); }
      if (m.kind === 'Imagen' || m.kind === 'JFIF') { const b = await get(m.path); if (vw !== v) return; if (!b) throw new Error('Ya no está en tu buzón.'); const u = URL.createObjectURL(b); v.off.push(() => URL.revokeObjectURL(u)); v.body.innerHTML = `<img alt="${esc(nice(m.title))}" src="${u}">`; return; }
      const h = m.preview ? await G.Cloud.file(m.preview) : null; if (vw !== v) return;
      if (!h) return fail(v, 'Este archivo no tiene vista previa. Usa el botón de arriba para abrirlo en su app.');
      v.body.innerHTML = '<iframe title="Vista previa" sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"></iframe>';
      v.body.firstChild.srcdoc = V.safeDoc(h);
    } catch (e) { console.error(e); if (vw === v) fail(v, e.message && !e.status ? e.message : 'No he podido descargarlo. Comprueba la conexión.', m); }
  }
  let lib = null;
  const pdfjs = () => lib || (lib = import(new URL('lib/pdf.min.mjs', document.baseURI)).then(p => { p.GlobalWorkerOptions.workerSrc = new URL('lib/pdf.worker.min.mjs', document.baseURI).href; return p; }).catch(e => { lib = null; throw e; }));
  async function pdf(v, blob) {
    const P = await pdfjs(), task = P.getDocument({ data: await blob.arrayBuffer(), isEvalSupported: false }), doc = await task.promise;
    if (vw !== v) return task.destroy();
    v.off.push(() => task.destroy());
    let zoom = 1; const first = (await doc.getPage(1)).getViewport({ scale: 1 });
    v.body.innerHTML = `<div class="pages">${Array.from({ length: doc.numPages }, (_, i) => `<div class="pg" data-n="${i + 1}" style="aspect-ratio:${first.width}/${first.height}"></div>`).join('')}</div>
      <div class="vw-t"><button data-z="-1" aria-label="Alejar">−</button><span>1 / ${doc.numPages}</span><button data-z="1" aria-label="Acercar">+</button></div>`;
    const pages = v.body.querySelector('.pages'), lab = v.body.querySelector('.vw-t span'), live = new Map();
    const draw = async el => {
      const n = +el.dataset.n, key = n + '@' + zoom; if (live.get(n) === key) return; live.set(n, key);
      const page = await doc.getPage(n), base = page.getViewport({ scale: 1 }), w = el.clientWidth;
      el.style.aspectRatio = base.width + '/' + base.height;
      const vp = page.getViewport({ scale: Math.min(w / base.width * Math.min(devicePixelRatio || 1, 2.5), 4) });
      const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
      await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
      if (live.get(n) === key) el.replaceChildren(c);
    };
    const near = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) draw(e.target).catch(() => {}); else { live.delete(+e.target.dataset.n); e.target.replaceChildren(); } }), { root: v.body, rootMargin: '900px 400px' });
    pages.querySelectorAll('.pg').forEach(p => near.observe(p)); v.off.push(() => near.disconnect());
    v.body.addEventListener('scroll', () => { const mid = v.body.scrollTop + v.body.clientHeight / 3; let n = 1; for (const p of pages.children) { if (p.offsetTop <= mid) n = +p.dataset.n; else break; } lab.textContent = `${n} / ${doc.numPages}`; }, { passive: true });
    v.body.querySelectorAll('[data-z]').forEach(b => b.onclick = () => {
      const z = Math.max(1, Math.min(3, zoom + (+b.dataset.z) * .5)); if (z === zoom) return;
      const k = z / zoom, y = v.body.scrollTop, x = v.body.scrollLeft; zoom = z; pages.style.width = z * 100 + '%';
      v.body.scrollTop = y * k; v.body.scrollLeft = x * k + v.body.clientWidth * (k - 1) / 2;
      pages.querySelectorAll('.pg').forEach(p => { if (p.firstChild) draw(p).catch(() => {}); });
    });
  }
})(window);
