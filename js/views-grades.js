/* MiCentro · Notas: tu media por asignatura, qué necesitas y simulador.
   Lo que mueves en el simulador se guarda aparte (s.gradeEdit) y nunca cambia tus notas reales. */
(function (G) {
  'use strict';
  const { I, esc } = UI, C = Core, V = G.Views, A = G.Act, N = G.Grades;
  const S = () => Store.s, sh1 = (v, d) => N.show(v, d);
  const grade = id => (S().grades || []).find(x => x.id === id) || { id, parts: [], items: [] };
  const edit = id => (S().gradeEdit || {})[id] || {};
  const model = id => N.build(grade(id), edit(id));
  const change = (id, f) => Store.update(s => { const all = s.gradeEdit || (s.gradeEdit = {}); f(all[id] || (all[id] = {})); });
  const target = id => edit(id).target || 5;
  const tone = v => v === null ? 'var(--g)' : v < 5 ? 'var(--red2)' : v < 7 ? 'var(--cal)' : 'var(--fin2)';
  const pct = v => sh1(v, 1) + '%';
  const cloudOn = () => G.Cloud.ready() || S().demo;

  /* una frase con lo que falta para llegar a `t` */
  function phrase(b, t, short) {
    const n = N.need(b, t), goal = t === 5 ? 'aprobar' : `un ${sh1(t)}`;
    if (n.state === 'need') return short ? `Para ${goal} necesitas un ${sh1(n.need)}` : `Necesitas un <b>${sh1(n.need)}</b> ${n.one ? `en «${esc(n.one)}»` : 'de media en todo lo que queda'}`;
    if (n.state === 'fail') return short ? `No llegas al mínimo en ${n.name}` : `Con un suspenso en <b class="t">${esc(n.name)}</b> no apruebas, dé lo que dé la media`;
    if (n.state === 'min') return short ? `Necesitas un ${sh1(n.need)} en ${n.name}` : `Necesitas un <b>${sh1(n.need)}</b> en «${esc(n.name)}», por el mínimo que exige`;
    if (n.state === 'no') return short ? `Ya no llegas ${t === 5 ? 'a aprobar' : 'a ' + goal}` : `No llegas ni con todo dieces: lo máximo es un <b>${sh1(Math.floor(n.max * 10 + 1e-6) / 10)}</b>`;
    if (n.state === 'sure') return short ? (t === 5 ? 'Aprobado asegurado' : `El ${sh1(t)} ya es tuyo`) : 'Ya lo tienes asegurado, saques lo que saques';
    if (n.state === 'got') return short ? 'Todo evaluado' : 'Con estas notas lo consigues';
    return short ? 'Todo evaluado' : 'Con estas notas no llegas';
  }

  /* ---------- lista de asignaturas (pestaña Notas de la Uni) ---------- */
  /* la media, para la cabecera de Uni */
  V.gradeStat = () => {
    const s = S(), list = s.subjects.map(x => ({ x, b: model(x.id), ects: grade(x.id).ects })), real = N.overall(list, 'real'), sim = list.some(l => l.b.simmed), o = sim ? N.overall(list) : real;
    return o && s.grades && s.grades.length ? V.stat(sh1(o.avg, 2), sim ? 'tu media si sacas eso' : 'tu media ahora', sim ? (real ? `Sin simular, ${sh1(real.avg, 2)}` : 'Aún sin notas reales') : `Con ${o.n} de ${list.length} asignaturas evaluadas`) : V.stat('–', 'Aún sin media', 'Falta leer tus notas');
  };
  V.grades = () => {
    const s = S(), list = s.subjects.map(x => { const g = grade(x.id); return { x, g, b: model(x.id), ects: g.ects }; });
    const running = (s.pending || []).some(p => p.agent === 'notas');
    if (!s.grades || !s.grades.length) return `<div class="cd empty">${I('chart', 28)}<b>Aún no he leído tus notas</b>Miro tus calificaciones en Canvas y saco los porcentajes de las guías docentes.<div><button class="btn w" data-act="readGrades"${running ? ' disabled' : ''}>${running ? 'Leyendo… tarda unos minutos' : 'Leer mis notas'}</button></div></div>`;
    const real = N.overall(list, 'real'), val = N.overall(list), sim = list.some(l => l.b.simmed);
    const shown = sim ? val : real;
    return `${shown && !sim ? '' : shown ? `<div class="cd g-all"><div class="grow"><span class="mu sm">${sim ? 'Tu media si sacas eso' : 'Tu media ahora'}</span><div class="big xl">${sh1(shown.avg, 2)}</div><span class="mu sm">${sim ? (real ? `Sin simular: ${sh1(real.avg, 2)}` : 'Aún sin notas reales') : `Con lo evaluado en ${shown.n} de ${list.length} asignaturas`}</span></div>${sim ? `<button class="btn sm" data-act="simOffAll">Quitar simulación</button>` : ''}</div>` : `<div class="cd ok">${I('clock', 20)}<div><b>Todavía no hay notas puestas</b><span>Entra en una asignatura para ver los porcentajes y probar notas</span></div></div>`}
      <div class="cd list">${list.map(({ x, b }) => { const j = V.subj(x.id), st = N.stats(b), has = b.parts.length; return `<a class="li tap" href="#/notas/${esc(x.id)}" data-key="g${esc(x.id)}"><i class="vbar" style="background:${j.color}"></i><div class="t"><b class="w2">${esc(j.name)}</b><span class="l2">${has ? `${b.simmed ? 'Simulado · ' : ''}${esc(phrase(b, target(x.id), true))}` : 'Faltan los porcentajes'}</span></div><span class="g-n" style="color:${tone(st.avg)}">${sh1(st.avg)}</span><span class="ch">${I('chev', 15)}</span></a>`; }).join('')}</div>
      <button class="btn full" data-act="readGrades"${running ? ' disabled' : ''}>${running ? '<span class="spin"></span>Leyendo tus notas…' : I('refresh', 17) + 'Buscar notas nuevas'}</button>
      <p class="note">${shown && shown.byEcts ? 'La media total tiene en cuenta los créditos. ' : ''}${s.gradesAt ? `Notas leídas ${C.relDay(s.gradesAt).toLowerCase()} a las ${C.hhmm(s.gradesAt)}.` : ''}</p>`;
  };
  A.simOffAll = () => { Store.update(s => Object.values(s.gradeEdit || {}).forEach(e => delete e.sim)); resetSliders(); App.render(); };
  A.readGrades = async () => {
    if (!cloudOn()) return V.connectSheet('canvas');
    const m = await G.Cloud.run('grades', { name: 'Notas', color: 'var(--uni)', wait: 'Leyendo tus notas y las guías. Tarda unos minutos', steps: ['Entrando en Canvas', 'Leyendo tus calificaciones', 'Buscando los porcentajes en las guías docentes'] });
    if (m === 'demo') UI.toast('Tus notas están al día');
    App.render();
  };

  /* ---------- una asignatura ---------- */
  const leaf = (id, l, p, solo) => {
    const known = l.val !== null, at = known ? l.val : 5;
    return `<div class="g-l" data-key="${esc(l.id)}">
      <div class="row"><button class="grow g-t" data-act="gradeSheet" data-s="${esc(id)}" data-l="${esc(l.id)}">${solo ? '' : `<b>${esc(C.calm(l.name))}</b>`}<span>${l.sim !== null ? `Simulada${l.real !== null ? ` · la real es ${sh1(l.real, 2)}` : ''}` : l.real !== null ? (l.mine ? 'Nota que has puesto tú' : 'Nota de Canvas') : l.item && l.item.due ? `Sin nota · ${esc(C.relDay(l.item.due).toLowerCase())}` : 'Sin nota'}${solo ? '' : ` · vale ${pct(l.w)}`}</span></button>
      <button class="g-v${l.sim !== null ? ' sim' : ''}" data-act="gradeSheet" data-s="${esc(id)}" data-l="${esc(l.id)}" aria-label="Poner la nota de ${esc(l.name)}">${known ? sh1(l.val, 2) : '–'}</button></div>
      <input type="range" class="rng${known ? '' : ' off'}" min="0" max="10" step="0.1" value="${at}" style="--v:${known ? at * 10 : 0}%" data-sim="${esc(l.id)}" data-s="${esc(id)}" aria-label="Simular ${esc(l.name)}"></div>`;
  };
  V.notas = id => {
    const s = S(), x = s.subjects.find(k => k.id === id); if (!x) return '';
    const j = V.subj(id), g = grade(id), e = edit(id), b = model(id), st = N.stats(b), re = N.stats(b, 'real'), t = target(id), n = N.need(b, t);
    if ((s.gradeNews || []).some(k => k.course === id)) Store.update(k => (k.gradeNews = k.gradeNews.filter(q => q.course !== id)));
    const asked = (s.pending || []).some(p => p.agent === 'notas');
    const src = g.source, mat = src && src.id && s.materials.find(m => m.id === src.id);
    const head = `${V.nav('Uni', '#/uni', '', '')}<h1 class="lt">${esc(j.name)}</h1>`;
    const loose = b.loose.filter(i => i.grade !== null && i.grade !== undefined);
    const looseBox = loose.length ? `<div class="sec">No cuentan para la media</div><div class="cd list">${loose.map(i => `<button class="li tap" data-act="gradeSheet" data-s="${esc(id)}" data-l="${esc(i.id)}" data-key="${esc(i.id)}"><span class="t"><b>${esc(C.calm(i.name))}</b><span>${b.parts.length ? 'Toca si debería contar' : 'Nota de Canvas'}</span></span><span class="g-n">${sh1(i.grade, 2)}</span></button>`).join('')}</div>` : '';
    if (!b.parts.length) return `<div class="view sub">${head}<div class="cd empty">${I('chart', 28)}<b>No tengo los porcentajes</b>${esc(g.note || 'No he encontrado la guía docente de esta asignatura en Canvas.')}
      <div class="g-e"><button class="btn w full" data-act="weights" data-s="${esc(id)}">Ponerlos yo</button><button class="btn full" data-act="guideUp" data-s="${esc(id)}"${asked ? ' disabled' : ''}>${asked ? '<span class="spin"></span>Leyendo la guía…' : 'Subir la guía docente'}</button></div></div>${looseBox}</div>`;
    return `<div class="view sub">${head}
      <div class="cd g-hero"><div class="row"><div class="grow"><span class="mu sm">${b.simmed ? 'Si sacas eso' : 'Tu media ahora'}</span><div class="big xl" style="color:${tone(st.avg)}">${sh1(st.avg, 2)}</div></div>
        ${b.simmed ? `<button class="btn sm" data-act="simOff" data-s="${esc(id)}">Volver a la real</button>` : ''}</div>
        <div class="bar"><i style="width:${Math.min(100, st.done)}%"></i></div>
        <p class="mu sm">${b.simmed ? `${re.avg === null ? 'Aún no tienes notas reales' : `Tu media real es ${sh1(re.avg, 2)}`} · ` : ''}${st.avg === null ? 'Mueve las barras de abajo para probar notas' : st.pend ? `Cuenta el ${pct(st.done)} de la nota, falta el ${pct(st.pend)}` : 'Con todo evaluado, esta sería tu nota final'}</p></div>
      ${st.fails.length ? `<div class="cd g-warn">${I('flag', 18)}<p>${st.fails.map(f => `En <b>${esc(f.name)}</b> hace falta un ${sh1(f.min)} como mínimo${f.got === null ? ' y ya no se llega' : ` y llevas un ${sh1(f.got, 2)}`}.`).join(' ')} Aunque la media dé, suspenderías.</p></div>` : ''}
      <div class="cd g-need"><div class="row"><span class="grow">Quiero sacar un</span><button class="circ" data-act="target" data-s="${esc(id)}" data-d="-0.5" aria-label="Bajar el objetivo"${t <= 5 ? ' disabled' : ''}>−</button><b>${sh1(t)}</b><button class="circ" data-act="target" data-s="${esc(id)}" data-d="0.5" aria-label="Subir el objetivo"${t >= 10 ? ' disabled' : ''}>+</button></div>
        <p class="g-p ${['no', 'closed', 'fail'].includes(n.state) ? 'bad' : ['need', 'min'].includes(n.state) ? '' : 'good'}">${phrase(b, t)}</p>
        ${st.mins.filter(m => n.state !== 'fail' && !(n.state === 'min' && m.name === n.name) && (n.state !== 'need' || m.need > n.need)).map(m => `<p class="mu sm">Ojo: en ${esc(m.name)} necesitas al menos un ${sh1(m.need)} para llegar al mínimo.</p>`).join('')}</div>
      <div class="sec">Prueba tus notas<button data-act="weights" data-s="${esc(id)}">Cambiar %</button></div>
      ${Math.abs(b.total - 100) > .5 ? `<p class="note bad">Los porcentajes suman ${pct(b.total)}, no 100%. Revísalos en «Cambiar %».</p>` : ''}
      <div class="stack">${b.parts.map(p => { const solo = p.leaves.length === 1 && !p.leaves[0].item; const known = p.leaves.filter(l => l.val !== null), w = known.reduce((a, l) => a + l.w, 0);
        return `<section class="cd g-c" data-key="${esc(p.id)}"><div class="row"><b class="grow">${esc(p.name)}</b>${p.leaves.length > 1 && w ? `<span class="mu sm">media ${sh1(known.reduce((a, l) => a + l.w * l.val, 0) / w, 2)}</span>` : ''}<span class="pill">${pct(p.weight)}</span></div>
        ${p.min ? `<p class="mu sm">Mínimo un ${sh1(p.min)} para aprobar la asignatura</p>` : ''}${p.leaves.map(l => leaf(id, l, p, solo)).join('')}${p.leaves.some(l => l.item) ? `<button class="g-m" data-act="moreTests" data-s="${esc(id)}" data-p="${esc(p.id)}">${I('plus', 14)}Falta otra prueba aquí</button>` : ''}</section>`; }).join('')}</div>
      <p class="note">Mover una barra es solo una prueba: no cambia tu nota real. Toca el número para escribirla.</p>
      ${looseBox}
      <div class="sec">De dónde salen los porcentajes</div>
      <div class="cd g-src"><b>${e.parts ? 'Los has cambiado tú' : src ? esc(src.title) + (src.page ? ' · ' + esc(src.page) : '') : g.from === 'canvas' ? 'Pesos que el profesor puso en Canvas' : 'Guía docente'}</b>
        ${!e.parts && g.quote ? `<p class="g-q">«${esc(g.quote)}»</p>` : ''}${g.note ? `<p class="mu sm">${esc(g.note)}</p>` : ''}
        <div class="row wrap">${mat ? `<button class="btn sm" data-act="guideSee" data-id="${esc(mat.id)}">Ver la guía</button>` : ''}${e.parts && (g.parts || []).length ? `<button class="btn sm" data-act="weightsBack" data-s="${esc(id)}">Volver a los de la guía</button>` : ''}<button class="btn sm" data-act="guideUp" data-s="${esc(id)}"${asked ? ' disabled' : ''}>${asked ? 'Leyendo…' : 'Subir otra guía'}</button></div></div>
    </div>`;
  };

  /* ---------- simulador ---------- */
  document.addEventListener('input', ev => {
    const el = ev.target; if (!el.dataset.sim) return;
    const s = S(), all = s.gradeEdit || (s.gradeEdit = {}), e = all[el.dataset.s] || (all[el.dataset.s] = {});
    (e.sim || (e.sim = {}))[el.dataset.sim] = +el.value; App.render();   // se guarda al soltar
  });
  document.addEventListener('change', ev => { if (ev.target.dataset.sim) Store.save(); });
  /* las barras no se repintan solas (podrías tenerlas agarradas): al restaurar se recolocan a mano */
  const resetSliders = () => { const h = App.render; h(); document.querySelectorAll('[data-sim]').forEach(el => (el.value = el.getAttribute('value'))); };
  A.simOff = el => { change(el.dataset.s, e => delete e.sim); resetSliders(); };
  A.target = el => { const id = el.dataset.s, t = Math.min(10, Math.max(5, target(id) + +el.dataset.d)); change(id, e => (e.target = t)); App.render(); };
  /* una prueba que aún no está en Canvas: reparte el peso del apartado también con ella */
  A.moreTests = el => { change(el.dataset.s, e => { const x = e.extra || (e.extra = {}); x[el.dataset.p] = (x[el.dataset.p] || 0) + 1; }); App.render(); UI.toast('Añadida. Mueve su barra para probar notas'); };
  A.guideSee = el => V.viewFile(el.dataset.id);

  /* poner la nota real, simular o mover de apartado */
  A.gradeSheet = el => {
    const id = el.dataset.s, lid = el.dataset.l, b = model(id), lo = b.loose.find(i => i.id === lid);
    const p = b.parts.find(q => q.leaves.some(l => l.id === lid)), l = p && p.leaves.find(q => q.id === lid), it = lo || (l && l.item);
    if (!l && !lo) return;
    const name = it ? C.calm(it.name) : p.name, cur = l ? (l.sim !== null ? l.sim : l.real) : it.grade;
    const { el: sh } = UI.sheet(`<div class="sh-h"><span class="ico" style="--c:var(--uni)">${I('chart', 20)}</span><div><b class="fn">${esc(name)}</b><span class="mu sm">${l ? `Vale el ${pct(l.w)} de la asignatura` : 'Ahora no cuenta para la media'}${it && it.grade != null && it.points && it.points !== 10 ? ` · ${sh1(it.score, 2)} de ${sh1(it.points, 2)} puntos` : ''}</span></div></div>
      ${l ? `<label class="field"><span>Nota de 0 a 10</span><input name="g" inputmode="decimal" autocomplete="off" placeholder="Ej.: 7,5" value="${cur === null ? '' : sh1(cur, 2)}"></label>
      <div class="two"><button class="btn full" data-k="sim">Solo probar</button><button class="btn full pri" data-k="real">Es mi nota</button></div>
      <p class="note">«Es mi nota» la guarda como real, por ejemplo si te la han dicho en clase.</p>
      ${l.rest && (edit(id).extra || {})[p.id] ? `<button class="btn full" style="margin-top:12px" data-k="less">Quitar una prueba que añadí</button>` : ''}${l.mine ? `<button class="btn full" style="margin-top:12px" data-k="del">Quitar la nota que puse</button>` : ''}` : ''}
      ${it && b.parts.length ? `<label class="field" style="margin-top:18px"><span>Cuenta dentro de</span><select name="p"><option value="">No cuenta para la media</option>${b.parts.map(q => `<option value="${esc(q.id)}"${p && p.id === q.id ? ' selected' : ''}>${esc(q.name)} (${pct(q.weight)})</option>`).join('')}</select></label>` : ''}`);
    const read = () => { const g = N.parse(sh.querySelector('[name=g]').value); if (g >= 0 && g <= 10) return Math.round(g * 100) / 100; UI.toast('Pon una nota entre 0 y 10', 'x', 'var(--red)'); return null; };
    const on = (k, f) => { const x = sh.querySelector(`[data-k=${k}]`); if (x) x.onclick = f; };
    const done = msg => { UI.close(); resetSliders(); if (msg) UI.toast(msg); };
    on('sim', () => { const g = read(); if (g === null) return; change(id, e => ((e.sim || (e.sim = {}))[lid] = g)); done(); });
    on('real', () => { const g = read(); if (g === null) return; change(id, e => { (e.real || (e.real = {}))[lid] = g; if (e.sim) delete e.sim[lid]; }); done('Nota guardada'); });
    on('del', () => { change(id, e => { delete e.real[lid]; if (e.sim) delete e.sim[lid]; }); done('Nota quitada'); });
    on('less', () => { change(id, e => { e.extra[p.id]--; }); done('Quitada'); });
    const sel = sh.querySelector('[name=p]');
    if (sel) sel.onchange = () => { change(id, e => ((e.map || (e.map = {}))[it.id] = sel.value)); done(sel.value ? 'Ahora cuenta en ese apartado' : 'Ya no cuenta para la media'); };
  };

  /* ---------- porcentajes ---------- */
  A.weights = el => {
    const id = el.dataset.s, b = model(id);
    let rows = b.parts.map(p => ({ id: p.id, name: p.name, weight: p.weight, min: p.min || '', count: p.count, note: p.note }));
    if (!rows.length) rows = [{ id: 'u' + Store.id(), name: 'Examen final', weight: '', min: '' }, { id: 'u' + Store.id(), name: 'Trabajos', weight: '', min: '' }];
    const line = r => `<div class="g-w" data-id="${esc(r.id)}"><input name="n" value="${esc(r.name)}" placeholder="Nombre" aria-label="Nombre"><input name="w" inputmode="decimal" value="${r.weight === '' ? '' : sh1(r.weight, 2)}" placeholder="%" aria-label="Porcentaje"><input name="m" inputmode="decimal" value="${r.min ? sh1(r.min, 2) : ''}" placeholder="–" aria-label="Nota mínima"><button class="circ" data-del aria-label="Quitar ${esc(r.name)}">${I('x', 15)}</button></div>`;
    const { el: sh } = UI.sheet(`<div class="sh-h"><span class="ico" style="--c:var(--uni)">${I('chart', 20)}</span><div><b>Porcentajes</b><span class="mu sm">${esc(V.subj(id).name)}</span></div></div>
      <div class="g-w g-wh"><span>Apartado</span><span>%</span><span>Mínimo</span><span></span></div><div data-rows>${rows.map(line).join('')}</div>
      <button class="btn full" data-add>${I('plus', 17)}Añadir apartado</button><p class="note" data-sum></p><button class="btn full pri" style="margin-top:14px" data-ok>Guardar</button>`);
    const box = sh.querySelector('[data-rows]'), old = new Map(rows.map(r => [r.id, r]));
    const read = () => [...box.children].map(r => { const v = k => r.querySelector(`[name=${k}]`).value.trim(), o = old.get(r.dataset.id) || {}; return { id: r.dataset.id, name: v('n') || 'Apartado', weight: N.parse(v('w')) || 0, min: N.parse(v('m')) || undefined, count: o.count, note: o.note }; });
    const total = () => { const t = read().reduce((a, r) => a + r.weight, 0), p = sh.querySelector('[data-sum]'); p.textContent = `Suman ${pct(t)}${Math.abs(t - 100) > .5 ? '. Lo normal es que sumen 100%' : ''}`; p.classList.toggle('bad', Math.abs(t - 100) > .5); };
    total(); box.oninput = total;
    box.onclick = ev => { const d = ev.target.closest('[data-del]'); if (d) { d.parentElement.remove(); total(); } };
    sh.querySelector('[data-add]').onclick = () => { box.insertAdjacentHTML('beforeend', line({ id: 'u' + Store.id(), name: '', weight: '', min: '' })); box.lastElementChild.querySelector('input').focus(); };
    sh.querySelector('[data-ok]').onclick = () => {
      const r = read().filter(q => q.weight > 0);
      if (!r.length) return UI.toast('Pon al menos un porcentaje', 'x', 'var(--red)');
      if (r.some(q => q.weight > 100 || q.min > 10 || q.min < 0)) return UI.toast('Revisa los números: hay alguno imposible', 'x', 'var(--red)');
      change(id, e => (e.parts = r)); UI.close(); resetSliders(); UI.toast('Porcentajes guardados');
    };
  };
  A.weightsBack = async el => { if (!(await UI.confirmSheet({ icon: 'refresh', color: 'var(--uni)', title: '¿Volver a los de la guía?', sub: 'Se quitan los porcentajes que cambiaste. Tus notas se quedan.', ok: 'Sí, volver' }))) return; change(el.dataset.s, e => delete e.parts); resetSliders(); };

  /* subir la guía docente a mano: la lee la IA y saca los porcentajes */
  A.guideUp = el => {
    const id = el.dataset.s; if (!G.Cloud.ready()) return S().demo ? UI.toast('En modo demostración no se puede subir', 'x', 'var(--g)') : V.connectSheet('canvas');
    const f = document.createElement('input'); f.type = 'file'; f.accept = '.pdf,.doc,.docx,image/*';
    f.onchange = async () => {
      const x = f.files[0]; if (!x) return;
      if (x.size > 20e6) return UI.toast('Pesa más de 20 MB. Prueba con otra copia', 'x', 'var(--red)');
      UI.toast('Subiendo la guía…', 'up', 'var(--uni)');
      try { const path = await G.Cloud.upload(x); await G.Cloud.request('notas', { courses: [+id || id], guia: true, files: [{ path, name: x.name, type: x.type }], label: 'Guía docente' }); change(id, e => delete e.parts); UI.toast('Leyendo la guía. Tarda un par de minutos', 'spark', 'var(--uni)'); App.render(); }
      catch (e) { UI.toast('No se ha podido subir. Prueba otra vez', 'x', 'var(--red)'); }
    };
    f.click();
  };
})(window);
