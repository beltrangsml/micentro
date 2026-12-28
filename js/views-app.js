/* MiCentro · cambiar la propia app: la IA prepara el cambio aparte, tú lo ves con datos de ejemplo
   y solo se publica si lo aceptas. También se puede deshacer. */
(function (G) {
  'use strict';
  const { I, esc } = UI, C = Core, V = G.Views, A = G.Act;
  const S = () => Store.s, find = id => (S().appChanges || []).find(x => x.id === id);
  const busy = () => (S().pending || []).filter(p => p.agent === 'app');
  const ST = { lista: ['Lista para ver', 'p-a'], publicada: ['Publicada', 'p-g'], descartada: ['Descartada', ''], deshecha: ['Deshecha', ''], fallo: ['No ha salido', 'p-r'] };

  V.cambios = () => {
    const s = S(), l = s.appChanges || [], P = busy(), last = l.find(x => x.state === 'publicada'), color = Ops.COLORS[(s.ui || {}).color] ? s.ui.color : 'blanco';
    return `<div class="view sub">${V.nav('Ajustes', '#/ajustes', '')}
      <h1 class="lt">Cambiar la app</h1>
      <div class="sec">Colores</div>
      <div class="pals">${Object.entries(Ops.COLORS).map(([k, [n, d]]) => `<button class="pal ${k === color ? 'on' : ''}" data-act="appColor" data-k="${k}" data-color="${k}" aria-pressed="${k === color}">
        <span class="p-v2" aria-hidden="true"><span class="p-h"><i></i><b>2.340<small>,55 €</small></b></span>
          <span class="p-g2"><span><b>3</b><i class="r"></i></span><span><b>2</b><i></i></span></span><span class="p-bt"></span></span>
        <span class="p-n"><b>${n}</b><small>${d}</small><span class="p-c"><i style="background:var(--he)"></i><i style="background:var(--em)"></i><i style="background:var(--t2)"></i><i style="background:var(--bg)"></i></span></span><span class="p-k">${I('check', 14, 3)}</span></button>`).join('')}</div>
      <div class="sec">Pedir otra cosa</div>
      <p class="lead">Dime qué quieres distinto. Lo preparo aparte, te enseño cómo queda y solo se publica si te gusta.</p>
      <button class="btn full pri" data-act="appAsk">${I('spark', 18)}Pedir un cambio</button>
      ${P.map(p => `<div class="cd row one busy" data-key="${esc(p.id)}"><span class="spin"></span><div class="grow"><b>${esc(p.label || 'Preparando el cambio')}</b><span>Lo programo y lo pruebo. Puede tardar media hora</span></div></div>`).join('')}
      ${l.length ? `<div class="sec">Tus cambios</div>${l.map(x => { const st = ST[x.state] || ST.lista, w = x.busy;
        return `<section class="cd chg" data-key="${esc(x.id)}"><div class="row"><b class="grow">${esc(x.title || 'Cambio en la app')}</b><span class="pill ${st[1]}">${w ? 'En marcha' : st[0]}</span></div>
          ${x.summary ? `<p>${esc(x.summary)}</p>` : ''}${(x.detail || []).length ? `<ul>${x.detail.slice(0, 6).map(d => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}
          ${x.tests ? `<div class="mu sm row">${I('check', 15)}Pruebas: ${esc(x.tests)}</div>` : ''}
          ${w ? `<div class="btn full work"><span class="spin"></span>${w === 'volver' ? 'Deshaciendo' : 'Publicando'}</div>` : x.state === 'lista' ? `<div class="row two-b">${x.preview ? `<button class="btn" data-act="appSee" data-id="${esc(x.id)}">${I('eye', 17)}Ver cómo queda</button>` : ''}<button class="btn pri" data-act="appPublish" data-id="${esc(x.id)}">Publicar</button></div><button class="btn full lk" data-act="appDrop" data-id="${esc(x.id)}">No me convence</button>`
            : x === last ? `<button class="btn full" data-act="appBack" data-id="${esc(x.id)}">${I('refresh', 17)}Volver a como estaba antes</button>` : ''}</section>`; }).join('')}` : ''}
      <div class="sec">Orden</div><div class="cd list"><div class="li"><div class="t"><b>Pestañas e Inicio</b><span class="l2">Pídelo en cualquier chat: «pon Dinero lo primero», «quita los archivos de Inicio»</span></div>${s.ui && (s.ui.tabs || s.ui.home || s.ui.hide || s.ui.start) ? '<button class="pill" data-act="appReset">Como al principio</button>' : ''}</div></div></div>`;
  };
  let tc = 0;
  A.appColor = el => { const k = el.dataset.k; const save = () => { Store.update(s => { (s.ui = s.ui || {}).color = k; }); if (Cloud.ready() && !Store.s.demo) { clearTimeout(tc); tc = setTimeout(() => Cloud.backup().catch(() => {}), 2500); } };   // la copia sale ya: los widgets leen de ella el color
    if (document.documentElement.dataset.color === k) { if (!(Store.s.ui && Store.s.ui.color === k)) save(); return; } FX.wipe(getComputedStyle(el).getPropertyValue('--he'), () => { save(); App.render(); }); };
  A.appReset = () => { Store.update(s => { const c = s.ui && s.ui.color; s.ui = c ? { color: c } : {}; }); UI.toast('Orden original'); App.render(); };
  A.appAsk = el => {
    const { el: sh } = UI.sheet(`<div class="sh-h"><div><b>Pedir un cambio</b><span class="mu sm">Cuéntalo como se lo dirías a una persona</span></div></div>
      <label class="field"><span>Qué quieres cambiar</span><textarea name="i" placeholder="Ej.: añade en Dinero un botón para ver solo los gastos de esta semana">${esc((el && el.dataset && el.dataset.q) || '')}</textarea></label>
      <button class="btn full pri" data-k="ok">${I('spark', 18)}Prepararlo</button><p class="note">No cambia nada hasta que lo veas y lo aceptes.</p>`);
    sh.querySelector('[data-k=ok]').onclick = async () => { const t = sh.querySelector('textarea').value.trim(); if (!t) return UI.toast('Escribe qué quieres cambiar', 'x', 'var(--red)'); UI.close(); await V.askApp(t); };
  };
  V.askApp = async t => {
    if (!G.Cloud.ready()) return UI.toast('En modo demostración no se puede cambiar la app', 'x', 'var(--g)');
    await G.Cloud.run('app', { name: 'App', wait: 'Preparando el cambio. Te aviso para que lo veas' }, { hacer: 'preparar', pedido: t }, t.slice(0, 80));
    if (location.hash !== '#/cambios') location.hash = '#/cambios'; else App.render();
  };
  /* vista previa: la app nueva entera, con datos de ejemplo y encerrada (no ve tus datos) */
  A.appSee = async el => {
    const x = find(el.dataset.id); if (!x) return; const v = V.shell(`Así quedaría: ${x.title}`);
    v.body.innerHTML = '<div class="vw-w"><span class="spin l"></span></div>';
    let b = null; try { b = await G.Cloud.blob(x.preview); } catch (e) {}
    if (!v.el.isConnected) return; if (!b) { v.body.innerHTML = `<div class="vw-w">${I('x', 30)}<b>No encuentro la vista previa</b></div>`; return; }
    const f = document.createElement('iframe'); f.title = 'Vista previa'; f.setAttribute('sandbox', 'allow-scripts'); f.srcdoc = await b.text(); v.body.replaceChildren(f);
  };
  const act = async (id, hacer, msg) => {
    await G.Cloud.run('app', { name: 'App', wait: msg }, { hacer, cambio: id }, hacer === 'volver' ? 'Deshacer el último cambio' : 'Publicar el cambio');
    Store.update(s => { const x = (s.appChanges || []).find(k => k.id === id); if (x) x.busy = hacer; }); App.render();
  };
  A.appPublish = async el => { const x = find(el.dataset.id); if (x && await UI.confirmSheet({ icon: 'check', color: 'var(--acc)', title: '¿Publicar este cambio?', sub: x.title, note: 'Si luego no te gusta, puedes volver a como estaba', ok: 'Publicar' })) await act(x.id, 'publicar', 'Publicando. La app se actualizará sola'); };
  A.appBack = async el => { const x = find(el.dataset.id); if (x && await UI.confirmSheet({ icon: 'refresh', color: 'var(--acc)', title: '¿Volver a como estaba?', sub: `Se quita «${x.title}». Tus datos no cambian.`, ok: 'Volver atrás' })) await act(x.id, 'volver', 'Deshaciendo. La app se actualizará sola'); };
  A.appDrop = el => { Store.update(s => { const x = (s.appChanges || []).find(k => k.id === el.dataset.id); if (x) x.state = 'descartada'; }); UI.toast('Descartado. La app sigue igual', 'x', 'var(--g)'); App.render(); };

  /* lo que se lanza desde un chat: rehacer un trabajo, apuntes o cambiar la app */
  G.Cloud.onRun = r => r.kind === 'mejorar' ? V.redoTask(r.id, r.instr) : r.kind === 'apuntes' ? G.Cloud.request('apuntes', { note: 'n' + Store.id(), subject: r.subject, courseId: +r.subject || 0, materials: r.materials, instrucciones: r.instr, label: r.instr.slice(0, 70) })
    : r.kind === 'parte' ? V.editNotes({ id: r.id, part: r.part, instr: r.instr }) : r.kind === 'app' ? G.Cloud.request('app', { hacer: 'preparar', pedido: r.instr, label: r.instr.slice(0, 80) }) : null;
})(window);
