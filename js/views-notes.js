/* MiCentro · Apuntes: pedirlos a tu manera, biblioteca por asignatura y tema, lector y tarjetas.
   Los apuntes se abren en un marco aislado (Notes.doc): no puede leer la app ni salir a internet. */
(function (G) {
  'use strict';
  const { I, esc } = UI, C = Core, V = G.Views, A = G.Act, N = G.Notes;
  const S = () => Store.s, CACHE = 'micentro-apuntes', IDX = 'apuntes/indice.json';
  const find = id => (S().notes || []).find(n => n.id === id);
  const data = id => (S().noteData || {})[id];
  const making = () => (S().pending || []).filter(p => p.agent === 'apuntes');
  const pl = (n, a, b) => `${n} ${n === 1 ? a : b || a + 's'}`;
  const bar = p => `<div class="bar"><i style="width:${p}%;background:var(--acc)"></i></div>`;

  /* ---------- pestaña Apuntes ---------- */
  V.notesTab = subject => {
    const s = S(), all = s.subjects.filter(x => subject === 'all' || x.id === subject), job = making().filter(p => subject === 'all' || !p.subject || p.subject === subject);
    const ask = `<button class="btn full pri" data-act="askNotes" data-s="${subject === 'all' ? '' : esc(subject)}">${I('pen', 18)}Pedir apuntes</button>`;
    const jobs = job.map(p => `<div class="cd row one busy" data-key="${esc(p.id)}"><span class="spin"></span><div class="grow"><b>${esc(p.label || 'Haciendo apuntes')}</b><span>${p.subject ? esc(V.subj(p.subject).name) + ' · ' : ''}Suele tardar entre 5 y 20 minutos</span></div></div>`).join('');
    const due = N.due(s.cards, s.cardState).length;
    const cards = subject === 'all' && due ? `<a class="cd tap row one" href="#/tarjetas"><span class="ico s">${I('cards', 17)}</span><div class="grow"><b>Repasar tarjetas</b><span>${pl(due, 'tarjeta')} para hoy</span></div><span class="ch">${I('chev', 15)}</span></a>` : '';
    const body = all.map(x => {
      const l = N.ofSubject(s.notes, x.id); if (!l.length) return ''; const j = V.subj(x.id);
      return l.map(n => { const p = N.progress(n, data(n.id));
        return `<section class="cd nb" data-key="${esc(n.id)}" style="--c:${j.color}"><a class="nb-h" href="#/cuaderno/${esc(n.id)}"><span class="sj">${esc(j.name)}</span><b class="tt">${esc(n.title)}</b><div class="row sm mu nb-p">${bar(p.pct)}<span>${p.done} de ${p.total}</span></div></a>
          ${n.temas.map(t => { const k = t.subs.filter(u => N.isKnown(n, data(n.id), u.id)).length; return `<a class="li tap" href="#/cuaderno/${esc(n.id)}/${esc(t.id)}"><span class="num">${esc(t.n)}</span><div class="t"><b class="w2">${esc(t.title)}</b><span>${pl(t.subs.length, 'apartado')}${k ? ` · ${k === t.subs.length ? 'te lo sabes' : pl(k, 'visto')}` : ''}</span></div><span class="ch">${I('chev', 15)}</span></a>`; }).join('')}
          <a class="btn full" href="#/leer/${esc(n.id)}${p.next ? '/' + esc(p.next.id) : ''}">${I('play', 16)}${p.done && p.next ? `Seguir en ${esc(p.next.n || p.next.title)}` : p.next ? 'Empezar a estudiar' : 'Volver a leerlo'}</a></section>`; }).join('');
    }).join('');
    const one = s.materials.filter(m => m.notesPath && (subject === 'all' || m.subject === subject));
    const ones = one.length ? `<div class="sec">Resúmenes de un archivo</div><div class="cd list">${one.map(m => V.fileRow(m, V.subj(m.subject).name)).join('')}</div>` : '';
    if (!body && !jobs && !ones) return `<div class="cd empty">${I('doc', 28)}<b>Tus apuntes vivirán aquí</b>Elige la asignatura, dime cómo los quieres y te los hago por temas y apartados.<div style="margin-top:18px">${ask}</div></div>`;
    return `${ask}${jobs}${cards}${body}${ones}`;
  };

  /* ---------- pedir apuntes ---------- */
  const IDEAS = ['Con muchos ejemplos', 'Sin fórmulas', 'Con esquemas', 'Muy resumidos', 'En inglés, como la asignatura', 'Con preguntas al final'];
  A.askNotes = el => {
    const s = S(), mat = el.dataset.m || '', m0 = mat && s.materials.find(m => m.id === mat);
    if (!s.subjects.length) return UI.toast('Primero necesito leer tus asignaturas de Canvas', 'x', 'var(--g)');
    let sj = (m0 && m0.subject) || el.dataset.s || s.subjects[0].id; const sel = new Set(mat ? [mat] : []);
    const { el: sh } = UI.sheet(`<div class="sh-h"><div><b>Pedir apuntes</b><span class="mu sm">Los hago exactamente como me digas</span></div></div>
      <label class="field"><span>Asignatura</span><select name="s">${s.subjects.map(x => `<option value="${esc(x.id)}" ${x.id === sj ? 'selected' : ''}>${esc(V.subj(x.id).name)}</option>`).join('')}</select></label>
      <label class="field"><span>Cómo los quieres</span><textarea name="i" style="min-height:112px" placeholder="Ej.: del tema 3, con ejemplos de España, sin fórmulas y con un esquema al final de cada apartado"></textarea></label>
      <div class="chips" style="margin:-4px -22px 16px;padding:0 22px">${IDEAS.map(t => `<button type="button" class="chip" data-idea="${esc(t)}">${esc(t)}</button>`).join('')}</div>
      <div class="field"><span>Archivos en los que me baso</span><div class="pickf" data-k="files"></div></div>
      <button class="btn full pri" data-k="ok">${I('spark', 18)}Hacer los apuntes</button>
      <p class="note">Leo los archivos enteros. Tarda unos minutos y puedes cerrar la app.</p>`);
    const box = sh.querySelector('[data-k=files]'), txt = sh.querySelector('[name=i]');
    const paint = () => { const l = V.usable().filter(m => m.subject === sj && m.kind !== 'Enlace' && m.kind !== 'Vídeo').sort((a, b) => a.title.localeCompare(b.title, 'es', { numeric: true }));
      box.innerHTML = l.length ? `<label class="pf"><input type="radio" name="how" ${sel.size ? '' : 'checked'} data-auto><span>Elígelos tú, según lo que pida</span></label>${l.map(m => `<label class="pf"><input type="checkbox" value="${esc(m.id)}" ${sel.has(m.id) ? 'checked' : ''}><span>${esc(C.calm(m.title.replace(/\.\w{2,4}$/, '').replace(/_/g, ' ')))}</span></label>`).join('')}` : '<p class="mu sm" style="padding:12px 14px">El profesor no comparte archivos en esta asignatura. Me baso en lo que escribas arriba.</p>'; };
    paint();
    sh.querySelector('[name=s]').onchange = e => { sj = e.target.value; sel.clear(); paint(); };
    box.onchange = e => { const i = e.target; if (i.dataset.auto !== undefined) { sel.clear(); box.querySelectorAll('[type=checkbox]').forEach(c => (c.checked = false)); return; } i.checked ? sel.add(i.value) : sel.delete(i.value); const a = box.querySelector('[data-auto]'); if (a) a.checked = !sel.size; };
    sh.querySelectorAll('[data-idea]').forEach(b => b.onclick = () => { const t = txt.value.trim(); if (!t.toLowerCase().includes(b.dataset.idea.toLowerCase())) txt.value = t ? `${t.replace(/[.,;]$/, '')}, ${b.dataset.idea.charAt(0).toLowerCase() + b.dataset.idea.slice(1)}` : b.dataset.idea; });
    sh.querySelector('[data-k=ok]').onclick = async () => {
      const i = txt.value.trim(); if (!i && !sel.size) return UI.toast('Dime de qué los quieres o elige un archivo', 'x', 'var(--red)');
      if (sel.size > 12) return UI.toast('Elige 12 archivos como mucho: los apuntes salen mejor tema a tema', 'x', 'var(--red)');
      UI.close(); await V.makeNotes({ subject: sj, materials: [...sel], instr: i });
    };
  };
  V.makeNotes = async ({ subject, materials, instr }) => {
    const s = S(), first = s.materials.find(m => m.id === materials[0]);
    const label = (instr || (first && C.calm(first.title.replace(/\.\w{2,4}$/, ''))) || 'Apuntes').slice(0, 70);
    const mode = await G.Cloud.run('notes', { name: 'Apuntes', color: 'var(--uni)', wait: 'Leyendo tus archivos. Te aviso cuando estén los apuntes', steps: ['Leyendo los archivos enteros', 'Ordenando por apartados', 'Escribiendo cada explicación', 'Creando ejemplos y esquemas', 'Preparando las tarjetas'] },
      { note: 'n' + Store.id(), subject, courseId: +subject || 0, materials, instrucciones: instr }, label);
    if (mode === 'demo') UI.toast('En modo demostración solo tienes los apuntes de ejemplo', 'doc', 'var(--g)');
    V.showNotes(subject); if (location.hash === '#/uni') App.render(); else location.hash = '#/uni';
  };
  A.makeNotes = el => A.askNotes({ dataset: { m: el.dataset.id } });

  /* ---------- cuaderno: índice de temas y apartados ---------- */
  V.cuaderno = (id, tema) => {
    const n = find(id); if (!n) return V.notFound();
    const d = data(id), p = N.progress(n, d), nc = S().cards.filter(c => c.note === id), due = N.due(nc, S().cardState).length, job = making().some(x => x.ref === id), R = 2 * Math.PI * 26;
    if (tema) setTimeout(() => { const t = document.getElementById('tema-' + tema); if (t && !t.dataset.seen) { t.dataset.seen = 1; t.scrollIntoView({ block: 'start' }); } }, 30);
    return `<div class="view sub">${V.nav('Uni', '#/uni', 'Apuntes', `<button data-act="noteMore" data-id="${esc(id)}" aria-label="Más opciones">${I('dots', 22)}</button>`)}
      <div class="mu sm">${esc(V.subj(n.subject).name)}</div><h1 class="h2" style="margin:4px 0 16px">${esc(n.title)}</h1>
      ${job ? `<div class="cd row one busy"><span class="spin"></span><div class="grow"><b>Haciendo el cambio que has pedido</b><span>Puedes seguir estudiando mientras</span></div></div>` : ''}
      <div class="cd"><div class="row" style="gap:16px"><svg class="svg" width="64" height="64" viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" fill="none" stroke="var(--s3)" stroke-width="6"/><circle class="ring" cx="32" cy="32" r="26" fill="none" stroke="var(--acc)" stroke-width="6" stroke-linecap="round" stroke-dasharray="${(R * p.pct / 100).toFixed(1)} ${R.toFixed(1)}" transform="rotate(-90 32 32)" ${p.pct ? '' : 'opacity="0"'}/><text x="32" y="37" text-anchor="middle" font-size="15" font-weight="600" fill="currentColor">${p.pct}%</text></svg>
        <div class="grow"><b style="font:600 17px var(--fd)">${p.done} de ${p.total} apartados</b><p class="mu sm" style="margin-top:2px">${p.next ? `Siguiente: ${esc([p.next.n, p.next.title].filter(Boolean).join(' '))}` : 'Te lo sabes entero'}</p></div></div>
        <div class="row two-b" style="margin-top:16px"><a class="btn pri" href="#/leer/${esc(id)}${p.next ? '/' + esc(p.next.id) : ''}">${I('play', 16)}Estudiar</a>${nc.length ? `<a class="btn" href="#/tarjetas/${esc(id)}">${I('cards', 17)}${due ? pl(due, 'tarjeta') : 'Tarjetas'}</a>` : `<button class="btn" data-act="noteEdit" data-id="${esc(id)}">${I('edit', 16)}Cambiar algo</button>`}</div></div>
      ${n.temas.map(t => `<div class="sec" id="tema-${esc(t.id)}">Tema ${esc(t.n)}. ${esc(t.title)}</div><div class="cd list">${t.subs.map(x => { const k = N.isKnown(n, d, x.id); return `<div class="li ck2${k ? ' on' : ''}" data-key="${esc(x.id)}"><button class="ckb" data-act="noteKnown" data-id="${esc(id)}" data-p="${esc(x.id)}" aria-label="${k ? 'Marcar como no sabido' : 'Marcar como sabido'}" aria-pressed="${k}">${I('check', 14, 2.8)}</button><a class="t" href="#/leer/${esc(id)}/${esc(x.id)}"><b class="w2">${x.n ? `<i class="nn">${esc(x.n)}</i>` : ''}${esc(x.title)}</b>${x.page ? `<span>${esc(x.page)}</span>` : ''}</a><span class="ch">${I('chev', 15)}</span></div>`; }).join('')}</div>`).join('')}
      ${(n.versions || []).length ? `<div class="sec">Versiones anteriores</div><div class="cd list">${n.versions.map((v, i) => `<div class="li"><div class="t"><b class="w2">${esc(v.cambio || 'Versión anterior')}</b><span>${v.at ? 'De ' + esc(C.relDay(v.at).toLowerCase()) : ''}</span></div><button class="pill" data-act="noteBack" data-id="${esc(id)}" data-i="${i}">Volver a esta</button></div>`).join('')}</div>` : ''}</div>`;
  };
  A.noteKnown = el => { const n = find(el.dataset.id); if (!n) return; Store.update(s => { s.noteData = s.noteData || {}; s.noteData[n.id] = N.setKnown(n, s.noteData[n.id], el.dataset.p, !N.isKnown(n, s.noteData[n.id], el.dataset.p)); }); App.render(); };
  A.noteMore = el => {
    const n = find(el.dataset.id); if (!n) return;
    const { el: sh } = UI.sheet(`<div class="sh-h"><div><b class="fn">${esc(n.title)}</b><span class="mu sm">${n.at ? 'Actualizados ' + esc(C.relDay(n.at).toLowerCase()) : ''}</span></div></div>
      ${n.instr ? `<div class="quote">Los pediste así: ${esc(n.instr)}</div>` : ''}
      <button class="btn full" data-k="edit">${I('edit', 17)}Cambiar algo</button>
      <button class="btn full danger" style="margin-top:10px" data-k="del">${I('trash', 17)}Quitar de la biblioteca</button>`);
    sh.querySelector('[data-k=edit]').onclick = () => { UI.close(); setTimeout(() => A.noteEdit({ dataset: { id: n.id } }), 380); };
    sh.querySelector('[data-k=del]').onclick = async () => {
      UI.close(); await new Promise(r => setTimeout(r, 380));
      if (!(await UI.confirmSheet({ icon: 'trash', color: 'var(--red)', title: '¿Quitar estos apuntes?', sub: `${n.title}. Pierdes también lo que llevabas marcado.`, ok: 'Quitar', danger: true }))) return;
      if (await saveIdx(d => { d.notes = d.notes.filter(x => x.id !== n.id); return d; }, s => { s.notes = s.notes.filter(x => x.id !== n.id); delete (s.noteData || {})[n.id]; s.cards = s.cards.filter(c => c.note !== n.id); })) { UI.toast('Apuntes quitados', 'trash', 'var(--g)'); V.showNotes(); location.hash = '#/uni'; }
    };
  };
  /* el índice vive en tu buzón: primero se cambia allí y luego aquí */
  async function saveIdx(fn, local) {
    if (G.Cloud.ready()) { try { const d = await G.Cloud.editJson(IDX, x => Object.assign(fn(x), { at: new Date().toISOString() })); Store.update(s => { s.cloudSeen = Object.assign({}, s.cloudSeen, { apuntes: d.at }); }); } catch (e) { UI.toast('No he podido guardarlo. Prueba con conexión', 'x', 'var(--red)'); return false; } }
    Store.update(local); return true;
  }
  A.noteBack = async el => {
    const id = el.dataset.id, i = +el.dataset.i, n = find(id), v = n && n.versions[i]; if (!v) return;
    if (!(await UI.confirmSheet({ icon: 'refresh', color: 'var(--uni)', title: '¿Volver a esta versión?', sub: 'La de ahora no se pierde: queda en versiones anteriores.', ok: 'Volver a esta' }))) return;
    const swap = x => { const k = (x.versions || []).findIndex(y => y.path === v.path), o = x.versions[k]; if (!o) return x; const cur = { path: x.path, at: x.at, cambio: x.cambio || 'La que tenías antes de volver', temas: x.temas }; return Object.assign({}, x, { path: o.path, at: new Date().toISOString(), cambio: o.cambio, temas: o.temas || x.temas, versions: [cur].concat(x.versions.filter((_, j) => j !== k)) }); };
    if (await saveIdx(d => { d.notes = d.notes.map(x => (x.id === id ? swap(x) : x)); return d; }, s => { s.notes = s.notes.map(x => (x.id === id ? swap(x) : x)); })) { UI.toast('Hecho: has vuelto a esa versión'); App.render(); }
  };

  /* pedir un cambio en una parte (o en todo) */
  const QUICK = ['Explícalo más fácil', 'Pon más ejemplos', 'Hazlo más corto', 'Añade un esquema', 'Añade preguntas'];
  A.noteEdit = el => {
    const n = find(el.dataset.id); if (!n) return; const all = N.subs(n), cur = el.dataset.p || '';
    const { el: sh } = UI.sheet(`<div class="sh-h"><div><b>Cambiar los apuntes</b><span class="mu sm">Solo toco la parte que elijas. La versión de ahora se guarda</span></div></div>
      <label class="field"><span>Qué parte</span><select name="p"><option value="">Todos los apuntes</option>${all.map(x => `<option value="${esc(x.id)}" ${x.id === cur ? 'selected' : ''}>${esc([x.n, x.title].filter(Boolean).join(' ').slice(0, 70))}</option>`).join('')}</select></label>
      <label class="field"><span>Qué cambio</span><textarea name="i" style="min-height:100px" placeholder="Ej.: explícamelo como si no supiera nada, con un ejemplo de fútbol"></textarea></label>
      <div class="chips" style="margin:-4px -22px 16px;padding:0 22px">${QUICK.map(t => `<button type="button" class="chip" data-q="${esc(t)}">${esc(t)}</button>`).join('')}</div>
      <button class="btn full pri" data-k="ok">${I('spark', 18)}Hacer el cambio</button>`);
    const t = sh.querySelector('textarea'); sh.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { t.value = t.value.trim() ? t.value.trim() + '. ' + b.dataset.q : b.dataset.q; });
    sh.querySelector('[data-k=ok]').onclick = async () => { const i = t.value.trim(); if (!i) return UI.toast('Dime qué quieres cambiar', 'x', 'var(--red)'); UI.close(); await V.editNotes({ id: n.id, part: sh.querySelector('select').value, instr: i }); App.render(); };
  };
  V.editNotes = async ({ id, part, instr }) => {
    const n = find(id); if (!n) return; const x = N.subs(n).find(k => k.id === part);
    const mode = await G.Cloud.run('notes', { name: 'Apuntes', color: 'var(--uni)', wait: x ? `Cambiando ${x.n || x.title}. Te aviso` : 'Cambiando tus apuntes. Te aviso', steps: ['Leyendo esa parte', 'Escribiéndola de nuevo', 'Guardando la versión anterior'] },
      { note: id, cambiar: part || 'todo', subject: n.subject, courseId: +n.subject || 0, path: n.path, instrucciones: instr }, `${x ? [x.n, x.title].filter(Boolean).join(' ') : n.title}: ${instr}`.slice(0, 80));
    if (mode === 'demo') UI.toast('En modo demostración no se cambian', 'x', 'var(--g)');
  };

  /* ---------- lector ---------- */
  const DEMO = { 'demo-est': `<article class="tema" id="t7"><header><h1>Contraste de hipótesis</h1><p>Cómo decidir con datos si una afirmación se sostiene, sabiendo cuánto te puedes equivocar.</p></header>
    <section class="sub" id="s7-1"><h2>7.1 La idea: un juicio con datos</h2><span class="pag">Tema 7, págs. 2-5</span><div class="idea">Das algo por bueno y solo lo rechazas si los datos lo contradicen con fuerza.</div><p>Un contraste funciona como un juicio. Partes de que el acusado es inocente y miras las pruebas. Si son muy fuertes, lo condenas. Si no, lo dejas ir, aunque eso no demuestre que sea inocente.</p><div class="ej">Una marca dice que sus pilas duran 10 horas. Pruebas 40 pilas y duran 9,1 de media. ¿Es mala suerte con tu muestra o la marca exagera? El contraste responde a eso.</div></section>
    <section class="sub" id="s7-2"><h2>7.2 Hipótesis nula y alternativa</h2><span class="pag">Tema 7, págs. 6-9</span><div class="def"><p><b>Hipótesis nula (H₀)</b>: lo que se da por cierto al empezar. <b>Alternativa (H₁)</b>: lo que quieres demostrar.</p></div><div class="tabla"><table><tr><th></th><th>H₀</th><th>H₁</th></tr><tr><td>Pilas</td><td>Duran 10 h</td><td>Duran menos</td></tr><tr><td>Vacuna</td><td>No hace efecto</td><td>Protege</td></tr></table></div></section>
    <section class="sub" id="s7-3"><h2>7.3 Los dos errores posibles</h2><span class="pag">Tema 7, págs. 10-14</span><p>Puedes condenar a un inocente o soltar a un culpable. En estadística tienen nombre.</p><div class="clave">El <b>error de tipo I</b> es rechazar H₀ siendo cierta. El <b>de tipo II</b>, no rechazarla siendo falsa. Si bajas uno, sube el otro.</div><div class="truco">Tipo I: <b>I</b>nocente condenado.</div></section>
    <section class="sub" id="s7-4"><h2>7.4 El p-valor</h2><span class="pag">Tema 7, págs. 15-21</span><div class="idea">Lo raros que serían tus datos si H₀ fuera cierta.</div><figure><svg viewBox="0 0 320 120"><path d="M10 100C90 100 110 14 160 14S230 100 310 100" fill="none" stroke="currentColor" stroke-width="2"/><path d="M244 100V80C264 93 285 98 310 100Z" fill="#34d296"/><path d="M10 100H310" stroke="currentColor" stroke-opacity=".3"/></svg><figcaption>La zona verde es el p-valor: cuanto más pequeña, más pruebas contra H₀.</figcaption></figure><div class="ojo">Un p-valor de 0,03 no significa que H₀ tenga un 3 % de ser cierta.</div><details><summary>Si p = 0,02 y α = 0,05, ¿qué haces?</summary><p>Rechazas H₀, porque 0,02 es menor que 0,05.</p></details></section></article>` };
  /* se guardan en el iPhone para estudiar sin conexión */
  async function html(n) {
    if (!G.Cloud.ready()) return DEMO[n.id] || null;
    const key = `https://apuntes.local/${n.path}?v=${encodeURIComponent(n.at || '')}`; let c = null;
    try { c = await caches.open(CACHE); const hit = await c.match(key); if (hit) return await hit.text(); } catch (e) {}
    let b = null; try { b = await G.Cloud.blob(n.path); } catch (e) { const old = c && (await c.match(key, { ignoreSearch: true })); if (old) return old.text(); throw e; }
    if (!b) return null; const t = await b.text();
    try { if (c) { await c.delete(key, { ignoreSearch: true }); await c.put(key, new Response(t, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })); } } catch (e) {}
    return t;
  }
  V.forgetNotes = () => { try { caches.delete(CACHE).catch(() => {}); } catch (e) {} };
  let part = '';   // apartado que estás viendo
  const frame = () => document.getElementById('nota');
  const tell = o => { const f = frame(); if (f && f.contentWindow) f.contentWindow.postMessage(o, '*'); };
  V.leer = (id, sub) => {
    const n = find(id); if (!n) return V.notFound();
    setTimeout(async () => {
      const f = frame(); if (!f || f.dataset.on) return; f.dataset.on = 1; part = sub || '';
      let h = null; try { h = await html(n); } catch (e) {}
      if (!f.isConnected) return; const w = document.getElementById('nota-w');
      if (!h) { if (w) w.innerHTML = `${I('cloud', 28)}<b>No he podido abrirlos</b><span class="mu">La primera vez hace falta conexión. Después los tienes también sin internet.</span>`; return; }
      f.onload = () => { f.classList.add('on'); if (w) w.remove(); }; f.srcdoc = N.doc(n, h, data(id), sub, (S().ui || {}).color !== 'noche'); if (n.kind !== 'kit') { const c = getComputedStyle(document.documentElement), g = k => c.getPropertyValue(k).trim(); if ((S().ui || {}).color !== 'noche') f.srcdoc = f.srcdoc.replace('</head>', () => `<style>html.claro{--bg:${g('--bg')};--c2:${g('--s2')};--tx:${g('--tx')};--t2:${g('--tx2')};--g:${g('--g')};--a:${g('--acc')};--ro:${g('--pink')}}</style></head>`); }
    }, 0);
    return `<div class="view sub rd">${V.nav('', '#/cuaderno/' + esc(id), n.title, `<button data-act="noteIndex" data-id="${esc(id)}" aria-label="Índice">${I('list', 21)}</button><button data-act="noteHere" data-id="${esc(id)}" aria-label="Cambiar esta parte">${I('edit', 19)}</button>`)}
      <div class="rd-b" data-key="${esc(n.path + (n.at || ''))}"><div class="vw-w" id="nota-w"><span class="spin l"></span></div><iframe id="nota" title="${esc(n.title)}" sandbox="allow-scripts allow-modals"></iframe></div></div>`;
  };
  window.addEventListener('message', e => {
    const f = frame(); if (!f || e.source !== f.contentWindow || !e.data || typeof e.data !== 'object') return;
    if (e.data.mc === 'tap') return void Sound.play(e.data.done ? 'done' : 'tap');
    const id = (/^#\/leer\/([\w-]+)/.exec(location.hash) || [])[1]; if (!id || !find(id)) return;
    if (e.data.mc === 'save' && e.data.data && typeof e.data.data === 'object') {
      const o = {}; for (const [k, v] of Object.entries(e.data.data)) if (typeof v === 'string') o[k] = v;
      if (JSON.stringify(o).length < 6e5) Store.update(s => { (s.noteData = s.noteData || {})[id] = o; });
    } else if (e.data.mc === 'at' && typeof e.data.id === 'string') part = e.data.id;
    else if (e.data.mc === 'ask' && typeof e.data.id === 'string') A.noteEdit({ dataset: { id, p: e.data.id } });
  });
  A.noteHere = el => A.noteEdit({ dataset: { id: el.dataset.id, p: part } });
  A.noteIndex = el => {
    const n = find(el.dataset.id), d = data(n.id); if (!n) return;
    const { el: sh } = UI.sheet(`<div class="sh-h"><div><b>Índice</b></div></div>${n.kind === 'temas' ? `<div class="row" style="margin:-8px 0 18px"><button class="btn sm" data-z="-0.05" aria-label="Letra más pequeña">A−</button><button class="btn sm" data-z="0.05" aria-label="Letra más grande">A+</button><button class="btn sm" data-claro>Fondo claro u oscuro</button></div>` : ''}
      ${n.temas.map(t => `<div class="kick" style="margin:18px 0 2px">Tema ${esc(t.n)}. ${esc(t.title)}</div><div class="cd list">${t.subs.map(x => `<button class="li tap${x.id === part ? ' here' : ''}" data-p="${esc(x.id)}"><span class="t"><b class="w2">${x.n ? `<i class="nn">${esc(x.n)}</i>` : ''}${esc(x.title)}</b></span>${N.isKnown(n, d, x.id) ? `<span class="good">${I('check', 17)}</span>` : ''}</button>`).join('')}</div>`).join('')}`);
    sh.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { UI.close(); tell({ mc: 'go', id: b.dataset.p }); });
    sh.querySelectorAll('[data-z]').forEach(b => b.onclick = () => tell({ mc: 'z', d: +b.dataset.z }));
    const c = sh.querySelector('[data-claro]'); if (c) c.onclick = () => tell({ mc: 'claro' });
    const h = sh.querySelector('.here'); if (h) h.scrollIntoView({ block: 'center' });
  };

  /* resumen suelto de un archivo (los de antes de la biblioteca) */
  V.apuntes = id => {
    const m = S().materials.find(x => x.id === id); if (!m || !m.notesPath) return V.notFound();
    setTimeout(() => G.Cloud.file(m.notesPath).then(h => { const f = document.getElementById('ap-frame'); if (f && !f.srcdoc) f.srcdoc = V.safeDoc(h || '<p>No encuentro los apuntes.</p>'); }).catch(() => UI.toast('No pude abrir los apuntes', 'x', 'var(--red)')), 0);
    return `<div class="view sub rd">${V.nav('Uni', '#/uni', 'Apuntes')}<div class="rd-b"><iframe id="ap-frame" class="on" title="Apuntes" sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox" style="background:#fff"></iframe></div></div>`;
  };

  /* ---------- tarjetas con repaso espaciado ---------- */
  let deck = null, ci = 0, flip = false, ok = 0;
  V.resetCards = () => { deck = null; };
  V.tarjetas = note => {
    const s = S(), n = note && find(note), back = n ? '#/cuaderno/' + n.id : '#/estudio', all = s.cards.filter(c => !note || c.note === note);
    if (!deck) { deck = N.due(all, s.cardState).slice(0, 30); ci = 0; flip = false; ok = 0; }
    const nav = r => V.nav('', back, n ? n.title : 'Tarjetas', r || '');
    if (!all.length) return `<div class="view sub">${nav()}<div class="cd empty">${I('cards', 28)}<b>Aún no hay tarjetas</b>Se crean solas cuando pides apuntes de un tema.</div></div>`;
    if (ci >= deck.length) { const next = all.map(c => (s.cardState || {})[c.q]).filter(Boolean).sort((a, b) => a.due - b.due)[0], left = N.due(all, s.cardState).length;
      return `<div class="view sub">${nav()}<div class="cd empty">${deck.length ? `<div class="big xl">${ok}/${deck.length}</div><b>Sesión terminada</b>Las que has fallado volverán antes.` : `${I('check', 28)}<b>Vas al día</b>${next ? `La próxima toca ${esc(C.relDay(next.due).toLowerCase())}.` : ''}`}<div class="row" style="justify-content:center;margin-top:20px"><button class="btn" data-act="cardsAll" data-n="${esc(note || '')}">${left ? 'Seguir repasando' : 'Repasar todas'}</button><a class="btn pri" href="${back}">Listo</a></div></div></div>`; }
    const c = deck[ci], st = (s.cardState || {})[c.q], B = [['Otra vez', 'var(--red2)'], ['Difícil', 'var(--cal)'], ['Bien', 'var(--fin2)'], ['Fácil', 'var(--tx2)']];
    return `<div class="view sub">${nav(`<span class="mu">${ci + 1} de ${deck.length}</span>`)}
      <div class="bar" style="margin:6px 0 0"><i style="width:${ci / deck.length * 100}%;background:var(--acc)"></i></div>
      <div class="flash${flip ? ' vuelta' : ''}" data-act="flip" data-key="${ci}"><div class="cd front"><b>${esc(c.q)}</b><span class="mu sm">Toca para ver la respuesta</span></div><div class="cd front dorso"><span class="mu sm">${esc(c.q)}</span><p>${esc(c.a)}</p>${c.src ? `<span class="mu xs">${esc(c.src)}</span>` : ''}</div></div>
      <div class="rate${flip ? ' on' : ''}" ${flip ? '' : 'inert'}>${B.map(([t, col], v) => `<button style="color:${col}" data-act="rate" data-v="${v}">${t}<small>${N.every(st, v)}</small></button>`).join('')}</div></div>`;
  };
  A.flip = () => { if (!flip) { flip = true; App.render(); } };
  A.rate = el => { const c = deck[ci], v = +el.dataset.v; Store.update(s => { (s.cardState = s.cardState || {})[c.q] = N.rate(s.cardState[c.q], v); }); if (v >= 2) ok++; else if (v === 0 && deck.filter(x => x === c).length < 3) deck.push(c); ci++; flip = false; App.render(); };
  A.cardsAll = el => { const s = S(), all = s.cards.filter(c => !el.dataset.n || c.note === el.dataset.n), d = N.due(all, s.cardState); deck = (d.length ? d : all).slice(0, 30); ci = 0; flip = false; ok = 0; App.render(); };
})(window);
