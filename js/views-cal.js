/* MiCentro · Agenda (con voz), Ajustes, conexiones */
(function (G) {
  'use strict';
  const { I, esc } = UI, C = Core, V = G.Views, A = G.Act;
  const S = () => Store.s;
  const TYPE = { exam: ['Examen', 'var(--red)'], deadline: ['Entrega', 'var(--red)'], talk: ['Presentación', UI.soft('#ffd60a')], class: ['Clase', UI.soft('#5ac8fa')], study: ['Estudio', UI.soft('#8b7bff')], personal: ['Personal', 'var(--cal)'] };
  V.typeName = t => (TYPE[t] || TYPE.personal)[0];
  V.evColor = e => UI.soft((TYPE[e.type] || TYPE.personal)[1]);
  V.notFound = () => `<div class="view sub">${V.nav('Inicio', '#/panel', '')}<div class="cd empty" style="margin-top:12px"><b>No encontrado</b>Puede que ya no exista.</div></div>`;

  /* ---------------- AGENDA ---------------- */
  let sel = null, agView = 'semana', agMonth = 0;
  A.selDay = el => { sel = el.dataset.d; App.render(); };
  A.agView = el => { agView = el.dataset.v; if (agView === 'mes') agMonth = 0; App.render(); };
  A.agMonth = el => { agMonth = Math.max(0, Math.min(2, agMonth + +el.dataset.d)); const t = new Date(); const f = new Date(t.getFullYear(), t.getMonth() + agMonth, 1); sel = (agMonth === 0 ? C.startOfDay(t) : f).toISOString(); App.render(); };
  /* mes entero: el actual y los dos siguientes */
  V.month = (s, day, today) => {
    const f = new Date(today.getFullYear(), today.getMonth() + agMonth, 1), n = new Date(f.getFullYear(), f.getMonth() + 1, 0).getDate(), lead = (f.getDay() + 6) % 7;
    const cnt = d => s.events.filter(e => C.daysBetween(d, e.start) === 0).sort((a, b) => new Date(a.start) - new Date(b.start));
    const cells = Array.from({ length: lead }, () => '<span></span>').concat(Array.from({ length: n }, (_, i) => {
      const d = new Date(f.getFullYear(), f.getMonth(), i + 1), evs = cnt(d), past = d < today, isT = C.daysBetween(today, d) === 0, isS = C.daysBetween(day, d) === 0;
      return `<button class="${isS ? 'on' : ''} ${isT ? 'today' : ''} ${past ? 'past' : ''}" data-act="selDay" data-d="${d.toISOString()}" aria-label="${i + 1} ${esc(C.MESES[f.getMonth()])}, ${evs.length} eventos"><span class="n">${i + 1}</span><span class="ds">${evs.slice(0, 3).map(e => `<i style="background:${V.evColor(e)}"></i>`).join('')}</span></button>`;
    }));
    const total = s.events.filter(e => { const d = new Date(e.start); return d.getMonth() === f.getMonth() && d.getFullYear() === f.getFullYear(); }).length;
    return `<div class="cd mon">
      <div class="row mon-h"><button class="circ s" data-act="agMonth" data-d="-1" ${agMonth === 0 ? 'disabled' : ''} aria-label="Mes anterior">${I('chev', 16)}</button><div style="text-align:center"><b style="font:500 18px var(--fd);text-transform:capitalize">${esc(C.MESES[f.getMonth()])} ${f.getFullYear()}</b><div class="mu xs">${total} evento${total === 1 ? '' : 's'}</div></div><button class="circ s" data-act="agMonth" data-d="1" ${agMonth === 2 ? 'disabled' : ''} aria-label="Mes siguiente">${I('chev', 16)}</button></div>
      <div class="mon-g mon-w">${['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(x => `<span>${x}</span>`).join('')}</div>
      <div class="mon-g">${cells.join('')}</div>
      <div class="row" style="justify-content:center;gap:6px;margin-top:10px">${[0, 1, 2].map(i => `<i style="width:${i === agMonth ? 18 : 6}px;height:6px;border-radius:3px;background:${i === agMonth ? 'var(--tx)' : 'var(--s3)'};transition:width .2s"></i>`).join('')}</div></div>`;
  };
  V.agenda = () => {
    const s = S(), today = C.startOfDay(new Date());
    const day = sel ? new Date(sel) : today;
    const off = C.daysBetween(today, day), start = off < 7 ? today : new Date(+C.startOfDay(day) - 3 * C.DAY);
    const days = Array.from({ length: 7 }, (_, i) => new Date(+start + i * C.DAY));
    const on = d => s.events.filter(e => C.daysBetween(d, e.start) === 0).sort((a, b) => new Date(a.start) - new Date(b.start));
    const evs = on(day);
    const exams = s.events.filter(e => e.type === 'exam' && new Date(e.start) >= today).sort((a, b) => new Date(a.start) - new Date(b.start));
    const det = s.detected[0];
    return `<div class="view chatty">
      ${V.head(V.fresh('cal'), 'Agenda', `${off !== 0 ? `<button class="pill p-w" data-act="selDay" data-d="${today.toISOString()}">Hoy</button>` : ''}${V.refresh('cal')}<button class="circ" data-act="voice" aria-label="Dictar">${I('mic', 18)}</button><button class="circ pri" data-act="newEvent" aria-label="Añadir">${I('plus', 20)}</button>`, `
      <div class="seg">${[['semana', 'Semana'], ['mes', 'Mes']].map(([v, t]) => `<button class="${agView === v ? 'on' : ''}" data-act="agView" data-v="${v}">${t}</button>`).join('')}</div>
      ${agView === 'mes' ? '' : `<div class="week">${days.map((d, i) => { const dots = on(d).slice(0, 3).map(e => `<i style="width:5px;height:5px;border-radius:50%;background:${e.type === 'exam' || e.type === 'deadline' ? 'var(--t1)' : 'currentColor'}"></i>`).join(''); return `<button class="${C.daysBetween(d, day) === 0 ? 'on' : ''} ${i === 0 ? 'today' : ''}" data-act="selDay" data-d="${d.toISOString()}"><div class="xs mu" style="font-weight:500">${'DLMXJVS'[d.getDay()]}</div><div class="n">${d.getDate()}</div><div class="row" style="gap:3px;justify-content:center;height:5px">${dots}</div></button>`; }).join('')}</div>`}`)}
      ${agView === 'mes' ? V.month(s, day, today) : ''}
      ${det ? `<div class="cd row one" style="margin-top:14px"><div class="grow"><div class="mu xs">Lo he visto en ${esc(det.from)}${s.detected.length > 1 ? ` · 1 de ${s.detected.length}` : ''}</div><b style="font:500 14.5px var(--f)">${esc(det.title)} · ${esc(C.dayMonth(det.start))}, ${C.hhmm(det.start)}</b></div><button class="btn w sm" data-act="acceptDet">Añadir</button><button class="mu" data-act="rejectDet" aria-label="Ignorar">${I('x', 18)}</button></div>` : ''}
      <div class="sec"><b class="cap1">${esc(C.daysBetween(today, day) === 0 ? 'Hoy' : C.daysBetween(today, day) === 1 ? 'Mañana' : C.DIAS[day.getDay()] + ' ' + day.getDate() + (day.getMonth() !== today.getMonth() ? ' de ' + C.MESES[day.getMonth()].toLowerCase() : ''))}</b><span>${evs.length} evento${evs.length === 1 ? '' : 's'}</span></div>
      ${evs.length ? `<div class="evs">${evs.map(e => `<div class="row tap" style="gap:12px;align-items:stretch" data-act="evDetail" data-id="${e.id}"><span class="mu" style="width:46px;font:400 14px/1.3 var(--f);padding-top:4px;flex:none">${C.hhmm(e.start) === '00:00' ? 'Todo el día' : C.hhmm(e.start)}</span><div class="ev ${e.type === 'study' ? 'ai' : ''}" style="--c:${V.evColor(e)}"><b class="row" style="gap:6px;font:500 16px/1.3 var(--f)">${e.source === 'ai' ? `<span style="color:var(--tx2)">${I('spark', 14)}</span>` : ''}${esc(e.title)}</b><span class="mu" style="font-size:14px">${esc([e.end ? 'hasta ' + C.hhmm(e.end) : '', e.place, e.source === 'ai' ? 'Sugerido por la IA' : ''].filter(Boolean).join(' · ') || V.typeName(e.type))}</span></div></div>`).join('')}</div>`
        : `<div class="cd empty">${I('cal', 26)}<b>Día libre</b>Toca + o el micrófono para apuntar algo.</div>`}
      ${exams.length ? `<div class="sec">Exámenes<span>Cuenta atrás</span></div><div class="chips">${exams.map(x => `<div class="cd exm" style="--c:${V.subjColorFor(x)}"><b style="font:500 28px/1 var(--fd);letter-spacing:-1px">${C.daysBetween(today, x.start)}<span style="font-size:13px;color:var(--g);letter-spacing:0"> días</span></b><div style="font:500 13px var(--f);margin-top:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(x.title.replace(/^Examen (de )?/, ''))}</div><div class="mu xs">${esc(C.dayMonth(x.start))}</div></div>`).join('')}</div>` : ''}
      ${V.chatThread('cal')}
      ${V.chatBar('cal', ['¿Qué tengo esta semana?', 'Búscame huecos para estudiar', 'Pasa este horario a mi agenda (con foto)'])}
    </div>`;
  };
  V.subjColorFor = e => { const sj = S().subjects.find(x => e.title.toLowerCase().includes(x.name.toLowerCase())); return sj ? UI.soft(sj.color) : 'var(--red)'; };
  A.acceptDet = () => { Store.update(s => { const d = s.detected.shift(); Learn.detected(s, d, true); s.events.push({ id: Store.id(), title: d.title, type: ['exam', 'deadline', 'talk', 'class', 'study', 'personal'].includes(d.type) ? d.type : /examen|parcial|final/i.test(d.title) ? 'exam' : /entrega/i.test(d.title) ? 'deadline' : 'class', start: d.start, source: 'manual' }); }); UI.toast('Añadido a tu agenda'); App.render(); };
  A.rejectDet = () => { let l = []; Store.update(s => { l = Learn.detected(s, s.detected.shift(), false); Learn.cleanDetected(s); }); UI.toast('Descartado', 'x', 'var(--g)'); V.learned(l); App.render(); };
  A.evDetail = el => {
    const e = S().events.find(x => x.id === el.dataset.id); if (!e) return;
    const src = { canvas: 'Canvas', gmail: 'Gmail', manual: 'Tú', voice: 'Por voz', ai: 'Sugerido por la IA' }[e.source] || 'Tú';
    const { el: sh } = UI.sheet(`<div class="sh-h"><span class="ico" style="--c:${V.evColor(e)};width:46px;height:46px;border-radius:14px">${I(e.type === 'exam' ? 'doc' : e.type === 'study' ? 'cards' : 'cal', 21)}</span><div><b>${esc(e.title)}</b><span class="mu sm">${esc(V.typeName(e.type))} · añadido desde ${esc(src)}</span></div></div>
      <div class="cd list">${[['cal', C.longDate(e.start)], ['clock', C.hhmm(e.start) + (e.end ? ' – ' + C.hhmm(e.end) : '')], ...(e.place ? [['map', e.place]] : [])].map(r => `<div class="li"><span class="mu">${I(r[0], 18)}</span><div class="t"><b class="cap1">${esc(r[1])}</b></div></div>`).join('')}</div>
      <button class="btn full" style="margin-top:14px" data-k="edit">${I('edit', 17)}Editar</button>
      <button class="btn full danger" style="margin-top:10px;height:48px;font-size:15.5px" data-k="del">${I('trash', 17)}Borrar</button>`);
    sh.querySelector('[data-k=del]').onclick = () => { Store.update(s => (s.events = s.events.filter(x => x.id !== e.id))); UI.close(); UI.toast('Borrado', 'trash', 'var(--g)'); App.render(); };
    sh.querySelector('[data-k=edit]').onclick = () => { UI.close(); setTimeout(() => eventForm(e), 380); };
  };
  A.newEvent = () => eventForm(null);

  function eventForm(e, fromVoice) {
    const d = e && e.start ? new Date(e.start) : new Date(Date.now() + C.DAY);
    const iso = `${d.getFullYear()}-${C.pad(d.getMonth() + 1)}-${C.pad(d.getDate())}`;
    const { el } = UI.sheet(`<div class="sh-h"><span class="ico" style="--c:var(--cal);width:46px;height:46px;border-radius:14px">${I('calplus', 21)}</span><div><b>${e && e.id ? 'Editar evento' : 'Nuevo evento'}</b><span class="mu sm">Exámenes, entregas, planes…</span></div></div>
      <label class="field"><span>Título</span><input name="t" value="${esc(e ? e.title : '')}" placeholder="Ej.: Examen de Marketing"></label>
      <label class="field"><span>Tipo</span><select name="y">${Object.entries(TYPE).map(([k, v]) => `<option value="${k}" ${e && e.type === k ? 'selected' : ''}>${v[0]}</option>`).join('')}</select></label>
      <div class="two"><label class="field"><span>Día</span><input type="date" name="d" value="${iso}"></label><label class="field"><span>Hora</span><input type="time" name="h" value="${e && e.start ? C.hhmm(e.start) : '09:00'}"></label></div>
      <label class="field"><span>Lugar (opcional)</span><input name="p" value="${esc(e && e.place || '')}" placeholder="Ej.: Aula 1.05"></label>
      <button class="btn full pri" data-k="ok">${I('check', 18)}Guardar</button>`);
    el.querySelector('[data-k=ok]').onclick = () => {
      const t = el.querySelector('[name=t]').value.trim(), dv = el.querySelector('[name=d]').value, hv = el.querySelector('[name=h]').value || '09:00';
      if (!t || !dv) return UI.toast('Pon título y día', 'x', 'var(--red)');
      const start = new Date(dv + 'T' + hv + ':00').toISOString(), type = el.querySelector('[name=y]').value, place = el.querySelector('[name=p]').value.trim() || null;
      saveEvent(e && e.id ? e.id : null, { title: t, type, start, place, source: fromVoice ? 'voice' : (e && e.source) || 'manual' });
      UI.close();
    };
  }
  function saveEvent(id, data) {
    let blocks = 0;
    Store.update(s => {
      if (id) Object.assign(s.events.find(x => x.id === id), data);
      else {
        s.events.push({ id: Store.id(), ...data });
        // bloques de estudio automáticos antes de un examen
        if (data.type === 'exam' && s.settings.bloques) {
          const ex = new Date(data.start), n = Math.max(0, C.daysBetween(new Date(), ex));
          const offs = [1, 2, 4, 6, 9, 13, 18].filter(o => o < n);
          offs.forEach(o => { const st = new Date(+C.startOfDay(ex) - o * C.DAY); st.setHours(17, 0, 0, 0); const en = new Date(+st + 90 * 60000);
            s.events.push({ id: Store.id(), title: 'Estudiar · ' + data.title.replace(/^Examen (de )?/, ''), type: 'study', start: st.toISOString(), end: en.toISOString(), source: 'ai' }); });
          blocks = offs.length;
        }
      }
    });
    sel = C.startOfDay(data.start).toISOString();
    UI.toast(id ? 'Evento actualizado' : blocks ? `Guardado · +${blocks} bloques de estudio` : 'Guardado en tu agenda');
    if (location.hash !== '#/agenda') location.hash = '#/agenda'; else App.render();
  }

  /* ---------------- VOZ ---------------- */
  A.voice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const { el } = UI.sheet(`<div class="kick" style="justify-content:center">${SR ? 'Te escucho' : 'Escríbelo o díctalo con el teclado'}</div>
      <p data-k="txt" style="font:600 21px/1.35 var(--fd);text-align:center;margin:10px 8px 6px;letter-spacing:-.3px;min-height:56px;color:var(--tx)">${SR ? '…' : ''}</p>
      ${SR ? `<div class="wave" data-k="wave">${[10, 18, 28, 14, 34, 22, 38, 26, 16, 30, 20, 36, 24, 12, 28, 18, 10].map((h, i) => `<i style="height:${h}px;animation-delay:${i * 60}ms"></i>`).join('')}</div>` : ''}
      <form data-k="form" class="row" style="gap:8px;margin-bottom:14px"><input name="q" autocomplete="off" placeholder="“El examen de Marketing es el 18 a las 9”" style="flex:1;height:46px;border-radius:23px;background:var(--s2);border:0;padding:0 16px;font-size:16px;outline:none"><button class="ai-g" style="width:46px;height:46px;border-radius:50%;display:grid;place-items:center" aria-label="Entender">${I('up', 20, 2.2)}</button></form>
      <div data-k="res"></div>`, { onClose: () => rec && rec.abort() });
    let rec = null;
    const txt = el.querySelector('[data-k=txt]'), res = el.querySelector('[data-k=res]');
    const show = text => {
      txt.textContent = '“' + text + '”';
      const ev = C.parseEvent(text);
      if (!ev.ok) { res.innerHTML = `<div class="cd" style="font-size:14px;line-height:1.5"><b>No he pillado la fecha.</b> Prueba con “el 18”, “el viernes”, “mañana”…<div style="margin-top:12px"><button class="btn sm" data-k="manual">Rellenarlo a mano</button></div></div>`;
        res.querySelector('[data-k=manual]').onclick = () => { UI.close(); setTimeout(() => eventForm({ title: ev.title, type: ev.type, place: ev.place }, true), 380); }; return; }
      const d = new Date(ev.date), col = (TYPE[ev.type] || TYPE.personal)[1];
      const blocks = ev.type === 'exam' && S().settings.bloques ? [1, 2, 4, 6, 9, 13, 18].filter(o => o < C.daysBetween(new Date(), d)).length : 0;
      res.innerHTML = `<div style="border-radius:18px;background:var(--s2);padding:14px 16px;border-left:3.5px solid ${col}">
        <div class="row" style="justify-content:space-between"><span class="pill" style="background:color-mix(in srgb,${col} 18%,transparent);color:${col}">${esc(V.typeName(ev.type))}</span><span class="mu xs">Entendido así</span></div>
        <b style="display:block;font:500 18px var(--fd);margin:10px 0 8px">${esc(ev.title)}</b>
        <div style="display:grid;gap:6px;font-size:14px;color:var(--tx2)">
          <span class="row" style="gap:8px"><span class="mu">${I('cal', 15)}</span><span class="cap1">${esc(C.longDate(d))} de ${d.getFullYear()}</span></span>
          <span class="row" style="gap:8px"><span class="mu">${I('clock', 15)}</span>${ev.time ? C.hhmm(d) : '09:00 (no dijiste hora)'}</span>
          ${ev.place ? `<span class="row" style="gap:8px"><span class="mu">${I('map', 15)}</span>${esc(ev.place)}</span>` : ''}
          ${blocks ? `<span class="row" style="gap:8px;color:var(--tx2)">${I('spark', 15)}+ ${blocks} bloques de estudio antes</span>` : ''}</div></div>
        <div class="row" style="gap:10px;margin-top:16px"><button class="btn full" style="flex:1;font-size:15.5px" data-k="edit">Cambiar</button><button class="btn full pri" style="flex:1.6;font-size:15.5px" data-k="save">${I('check', 18)}Guardar</button></div>`;
      res.querySelector('[data-k=save]').onclick = () => { UI.close(); saveEvent(null, { title: ev.title, type: ev.type, start: ev.date, place: ev.place, source: 'voice' }); };
      res.querySelector('[data-k=edit]').onclick = () => { UI.close(); setTimeout(() => eventForm({ title: ev.title, type: ev.type, start: ev.date, place: ev.place }, true), 380); };
    };
    el.querySelector('[data-k=form]').onsubmit = e => { e.preventDefault(); const q = e.target.q.value.trim(); if (q) { rec && rec.abort(); const w = el.querySelector('[data-k=wave]'); w && w.remove(); show(q); } };
    if (SR) {
      try {
        rec = new SR(); rec.lang = 'es-ES'; rec.interimResults = true; rec.maxAlternatives = 1;
        rec.onresult = e => { const r = [...e.results].map(x => x[0].transcript).join(' '); txt.textContent = '“' + r + '”'; if (e.results[e.results.length - 1].isFinal) show(r); };
        rec.onend = () => { const w = el.querySelector('[data-k=wave]'); w && w.remove(); if (txt.textContent === '…') txt.textContent = 'Escríbelo abajo si prefieres'; };
        rec.onerror = () => { txt.textContent = 'No te he oído. Puedes escribirlo abajo.'; };
        rec.start();
      } catch (e) { txt.textContent = 'Escríbelo abajo'; }
    }
  };

  /* ---------------- CONEXIONES ---------------- */
  const CONN = {
    gmail: ['mail', 'Gmail', 'var(--mail)', 'Leer tus correos, preparar respuestas y enviarlas solo cuando tú lo confirmes.'],
    canvas: ['cap', 'Canvas · tu universidad', 'var(--uni)', 'Ver asignaturas, tareas, material y mensajes. Se usa un token que creas tú en Canvas → Cuenta → Configuración.'],
    calendar: ['cal', 'Google Calendar', 'var(--cal)', 'Leer tus eventos para enseñarlos en Agenda y buscarte huecos. Solo lectura: no toca tu calendario.'],
  };
  V.connectEmpty = k => `<div class="cd empty" style="margin-top:14px"><span class="ico" style="--c:${CONN[k][2]};width:56px;height:56px;border-radius:17px;margin:0 auto">${I(CONN[k][0], 26)}</span><b>Conecta ${esc(CONN[k][1])}</b>${esc(CONN[k][3])}<div style="margin-top:16px"><button class="btn w" data-act="connect" data-k="${k}">Cómo conectarlo</button></div></div>`;
  V.connectSheet = k => {
    const c = CONN[k], s = S();
    UI.sheet(`<div class="sh-h"><span class="ico" style="--c:${c[2]};width:52px;height:52px;border-radius:16px">${I(c[0], 24)}</span><div><b>${esc(c[1])}</b><span class="mu sm">${s.connections[k] ? 'Conectado' : 'Sin conectar'}</span></div></div>
      <p style="font-size:15px;line-height:1.55;color:var(--tx2);margin-bottom:16px">${esc(c[3])}</p>
      <div class="cd" style="font-size:14px;line-height:1.55;color:var(--tx2)"><b style="display:block;margin-bottom:4px">Cómo se activa</b>${k === 'bank' ? 'El banco todavía no se puede conectar: de momento apunta los movimientos a mano en Dinero.' : G.Cloud.ready() ? 'Ya funciona. Se actualiza solo cada mañana a las 7:30 y cuando tocas el botón de actualizar.' : s.demo ? 'Estás en modo demostración. Sal de él en Ajustes → Nube para usar tus datos reales.' : 'Pega tu token de GitHub en Ajustes → Nube y se conecta solo.'}</div>
      ${k !== 'bank' && !G.Cloud.ready() ? `<a class="btn full pri" style="margin-top:14px" href="#/nube" onclick="UI.close()">Ir a Ajustes → Nube</a>` : `<button class="btn full" style="margin-top:14px" onclick="UI.close()">Entendido</button>`}`);
  };
  A.connect = el => V.connectSheet(el.dataset.k);

  /* ---------------- AJUSTES ---------------- */
  V.ajustes = () => {
    const s = S(), st = s.settings;
    const sw = (k, label, sub, c = 'var(--uni)') => `<div class="li"><div class="t"><b style="font-weight:500">${label}</b>${sub ? `<span>${sub}</span>` : ''}</div><button class="sw ${st[k] ? 'on' : ''}" style="--c:${c}" data-act="setting" data-k="${k}" aria-label="${label}"></button></div>`;
    return `<div class="view sub">${V.nav('Inicio', '#/panel', '')}
      <h1 class="lt">Ajustes</h1>
      <div class="kick" style="margin:34px 0 4px">Nube</div>
      <div class="cd list"><a class="li tap" href="#/nube"><span class="ico s" style="--c:${G.Cloud.ready() ? 'var(--fin)' : 'var(--uni)'}">${I('cloud', 16)}</span><div class="t"><b style="font-weight:500">Conexión con la nube</b><span>${G.Cloud.ready() ? 'Gmail, Google Calendar y Canvas' : s.cloud.token ? 'Desactivado en modo demostración' : 'Sin conectar · toca para configurarlo'}</span></div><span class="row sm" style="gap:5px;color:${G.Cloud.ready() ? 'var(--fin2)' : 'var(--g)'}"><i class="dot" style="background:${G.Cloud.ready() ? 'var(--fin)' : '#5d5c67'}"></i>${G.Cloud.ready() ? 'Activa' : 'Configurar'}</span><span class="mu">${I('chev', 15)}</span></a></div>
      <div class="kick" style="margin:34px 0 4px">Conexiones</div>
      <div class="cd list">${Object.entries(CONN).map(([k, c]) => `<div class="li tap" data-act="connect" data-k="${k}"><span class="ico s" style="--c:${c[2]}">${I(c[0], 17)}</span><div class="t"><b style="font-weight:500">${esc(c[1])}</b></div><span class="row sm" style="gap:5px;color:${s.connections[k] ? 'var(--fin2)' : 'var(--g)'}"><i class="dot" style="background:${s.connections[k] ? 'var(--fin)' : '#5d5c67'}"></i>${s.connections[k] ? 'Conectado' : s.demo ? 'Demo' : 'Conectar'}</span><span class="mu">${I('chev', 15)}</span></div>`).join('')}</div>
      <div class="kick" style="margin:34px 0 4px">Automático</div>
      <div class="cd list"><a class="li tap" href="#/avisos"><span class="ico s">${I('bell', 16)}</span><div class="t"><b style="font-weight:500">Avisos en el iPhone</b><span>Entregas, notas y respuestas</span></div><span class="pill ${Avisos.state() === 'on' ? 'p-g' : ''}">${Avisos.state() === 'on' ? 'Activos' : 'Activar'}</span><span class="mu">${I('chev', 15)}</span></a><div class="li"><div class="t"><b style="font-weight:500">Resumen de la mañana</b><span class="l2">Correo, Canvas y calendario, cada día a las 7:30</span></div><span class="pill ${G.Cloud.ready() ? 'p-g' : ''}">${G.Cloud.ready() ? 'Activo' : 'Sin nube'}</span></div>
        <div class="li"><div class="t"><b style="font-weight:500">Quién hace cada cosa</b><span class="l2">Opus 5.6 los trabajos, los apuntes y los cambios en la app. Sonnet 5.6 todo lo demás</span></div></div>${sw('bloques', 'Bloques de estudio', 'Se crean solos antes de cada examen')}</div>
      <div class="kick" style="margin:34px 0 4px">La app</div>
      <div class="cd list"><a class="li tap" href="#/cambios"><span class="ico s">${I('edit', 16)}</span><div class="t"><b style="font-weight:500">Cambiar la app</b><span>Color, orden y lo que se te ocurra</span></div>${(s.appChanges || []).some(x => x.state === 'lista') ? '<span class="pill p-a">Por revisar</span>' : ''}<span class="mu">${I('chev', 15)}</span></a>
        <div class="li"><div class="t"><b style="font-weight:500">Sonidos al tocar</b><span class="l2">Se callan con el iPhone en silencio</span></div><button class="sw ${Sound.enabled() ? 'on' : ''}" role="switch" aria-checked="${Sound.enabled()}" style="--c:var(--uni)" data-act="sound" aria-label="Sonidos al tocar"></button></div></div>
      <div class="kick" style="margin:34px 0 4px">Voz</div>
      <div class="cd list">${(() => { const v = G.Voice && Voice.current(); return `<div class="li tap" data-act="voicePick"><span class="ico s" style="--c:var(--uni)">${I('head', 16)}</span><div class="t"><b style="font-weight:500">${v ? esc(Voice.label(v)) : 'Voz del sistema'}</b><span>${v ? Voice.quality(v) + ' · ' + esc(v.lang) : 'Elige la que más te guste'}</span></div><span class="pill ${v && Voice.quality(v) !== 'Estándar' ? 'p-g' : 'p-a'}">${v && Voice.quality(v) !== 'Estándar' ? 'Natural' : 'Mejorable'}</span><span class="mu">${I('chev', 15)}</span></div>`; })()}</div>
      <div class="kick" style="margin:34px 0 4px">Aprendizaje</div>
      <div class="cd list"><a class="li tap" href="#/memoria"><span class="ico s" style="--c:var(--uni)">${I('spark', 16)}</span><div class="t"><b style="font-weight:500">Memoria de los agentes</b><span>${Learn.rules(s).length} cosas aprendidas · puedes verlas y borrarlas</span></div><span class="mu">${I('chev', 15)}</span></a></div>
      <div class="kick" style="margin:34px 0 4px">Privacidad</div>
      <div class="cd list"><div class="li"><div class="t"><b style="font-weight:500">Pedir permiso antes de enviar</b><span>Correos, mensajes y tareas</span></div><span class="pill p-g">${I('lock', 11)}Siempre</span></div>
        <div class="li"><div class="t"><b style="font-weight:500">Dónde están tus datos</b><span class="l2">En este iPhone y en tu buzón privado de GitHub</span></div></div></div>
      <div class="kick" style="margin:34px 0 4px">Datos</div>
      <div class="cd list">
        <div class="li"><div class="t"><b style="font-weight:500">Modo demostración</b><span>${s.demo ? 'Viendo datos de ejemplo' : 'Usando tus datos reales'}</span></div><button class="sw ${s.demo ? 'on' : ''}" style="--c:var(--uni)" data-act="toggleDemo" aria-label="Modo demostración"></button></div>
        <div class="li"><div class="t"><b style="font-weight:500">Copia en tu nube</b><span>${G.Cloud.ready() ? (s.backupAt ? 'Última: ' + esc(C.relDay(s.backupAt).toLowerCase()) + ' ' + C.hhmm(s.backupAt) + ' · se hace sola' : 'Se hace sola cuando uses la app') : 'Necesita el token de GitHub'}</span></div><button class="pill" data-act="backupNow">Hacer ahora</button></div>
        <div class="li tap" data-act="restoreCloud"><div class="t"><b style="font-weight:500">Recuperar de la nube</b><span>Tras reinstalar: pega el token y recupera todo</span></div><span class="mu">${I('cloud', 17)}</span></div>
        <div class="li tap" data-act="importData"><div class="t"><b style="font-weight:500">Restaurar desde un archivo</b><span>Una copia que exportaste</span></div><span class="mu">${I('down', 17)}</span></div>
        <div class="li tap" data-act="exportData"><div class="t"><b style="font-weight:500">Exportar copia de seguridad</b><span>Todo menos el token de GitHub</span></div><span class="mu">${I('share', 17)}</span></div>
        <div class="li tap" data-act="wipe"><div class="t"><b style="font-weight:500;color:var(--red2)">Borrar todos los datos</b></div></div></div>
      <div class="row mu xs" style="justify-content:center;margin-top:22px;gap:6px">MiCentro · versión ${C.VERSION} · ${G.Cloud.ready() ? 'nube lista' : s.demo ? 'modo demostración' : s.cloud.token ? 'nube sin repositorio' : 'falta el token de GitHub'}</div>
    </div>`;
  };
  /* al activarlo suena para que lo oigas; al quitarlo ya ha sonado el último clic */
  A.sound = () => { const on = !Sound.enabled(); Store.update(s => { s.settings.sinSonido = !on; }); if (on) Sound.play('on'); App.render(); };
  A.setting = async el => {
    const k = el.dataset.k;
    Store.update(s => (s.settings[k] = !s.settings[k]));
    App.render();
  };
  A.toggleDemo = async () => {
    const s = S();
    if (s.demo) {
      if (!(await UI.confirmSheet({ icon: 'user', color: 'var(--uni)', title: '¿Empezar con tus datos?', sub: 'Se quitan los ejemplos. Tus alumnos, suscripciones y gastos futuros se conservan.', ok: 'Empezar' }))) return;
      Store.startReal(); UI.toast('Listo: ya usas tus datos');
    } else {
      if (!(await UI.confirmSheet({ icon: 'spark', color: 'var(--uni)', title: '¿Volver a la demostración?', sub: 'Se sustituyen tus datos por los de ejemplo', ok: 'Ver demostración', danger: true }))) return;
      Store.resetDemo();
    }
    App.render();
  };
  const askRestore = async b => {
    if (!(await UI.confirmSheet({ icon: 'cloud', color: 'var(--fin)', title: 'Tienes una copia en tu nube', sub: `Del ${b.at ? C.dayMonth(b.at) + ' a las ' + C.hhmm(b.at) : 'último uso'} · saldo ${C.money(b.balance || 0)} · ${b.moves} movimientos. ¿La recupero en este iPhone?`, ok: 'Recuperar mis datos' }))) return;
    try { Store.import(b.text); UI.toast('Datos recuperados'); } catch (e) { UI.toast(e.message || 'No pude recuperarla', 'x', 'var(--red)'); }
    App.render();
  };
  A.restoreCloud = async () => {
    if (!G.Cloud.ready()) return UI.toast('Primero pega tu token en Ajustes → Nube', 'x', 'var(--red)');
    let b; try { b = await G.Cloud.backupInfo(); } catch (e) {}
    if (!b) return UI.toast('Aún no hay copia en tu nube', 'x', 'var(--g)');
    askRestore(b);
  };
  A.backupNow = async () => {
    if (!G.Cloud.ready()) return UI.toast('Primero pega tu token en Ajustes → Nube', 'x', 'var(--red)');
    try { await G.Cloud.backup(); UI.toast('Copia guardada en tu nube'); } catch (e) { UI.toast('No pude guardar la copia', 'x', 'var(--red)'); }
    App.render();
  };
  A.importData = () => {
    const inp = document.createElement('input'); inp.type = 'file';
    inp.onchange = async () => {
      const f = inp.files && inp.files[0]; if (!f) return;
      let text; try { text = await f.text(); JSON.parse(text.replace(/^\uFEFF/, '').trim()); } catch (e) { return UI.toast(`«${f.name}» no es una copia de MiCentro. Elige el archivo micentro-….json`, 'x', 'var(--red)'); }
      if (!(await UI.confirmSheet({ icon: 'down', color: 'var(--fin)', title: '¿Restaurar esta copia?', sub: 'Se sustituyen los datos de este iPhone por los de la copia. El token de GitHub que tengas puesto se mantiene.', ok: 'Restaurar' }))) return;
      try { Store.import(text); } catch (e) { return UI.toast(e.message || 'No pude restaurarla', 'x', 'var(--red)'); }
      UI.toast(Store.s.cloud.token ? 'Copia restaurada' : 'Copia restaurada · pega tu token en Ajustes → Nube');
      App.render();
    };
    inp.click();
  };
  A.exportData = async () => {
    const blob = new Blob([Store.export()], { type: 'application/json' }), name = `micentro-${new Date().toISOString().slice(0, 10)}.json`;
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch (e) {} return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
  };
  A.wipe = async () => {
    if (!(await UI.confirmSheet({ icon: 'trash', color: 'var(--red)', title: '¿Borrar todo?', sub: 'No se puede deshacer. Exporta antes una copia si la quieres.', ok: 'Borrar todo', danger: true }))) return;
    Store.startReal(); Store.update(s => { s.money.owed = []; s.money.future = []; s.money.subs = []; s.memory = null; Learn.init(s); }); V.forgetNotes(); UI.toast('Datos borrados', 'trash', 'var(--g)'); location.hash = '#/hoy';
  };

  /* ---------------- MEMORIA DE LOS AGENTES ---------------- */
  const AGC = { mail: ['mail', 'var(--tx2)'], uni: ['cap', 'var(--tx2)'], money: ['wallet', 'var(--tx2)'], cal: ['cal', 'var(--tx2)'] };
  let ruleAgent = 'mail';
  V.memoria = () => {
    const s = S(), R = Learn.rules(s), on = R.filter(r => r.on).length;
    const group = k => { const rs = R.filter(r => r.agent === k); return `<div class="kick" style="margin:34px 0 4px;display:flex;align-items:center;gap:7px"><span style="color:${AGC[k][1]}">${I(AGC[k][0], 14)}</span>${Learn.AGENTS[k]}<span class="mu" style="margin-left:auto;text-transform:none;letter-spacing:0;font-weight:500">${rs.length || ''}</span></div>
      <div class="cd list">${rs.length ? rs.map(r => `<div class="li"><div class="t"><b style="font-weight:500;white-space:normal">${esc(r.text)}</b><span>${r.manual ? 'Se lo enseñaste tú' : r.on ? `Aplicando · visto ${r.n} ${r.n === 1 ? 'vez' : 'veces'}` : `Aprendiendo · ${r.n} de ${Learn.MIN}`}</span></div><span class="pill ${r.on ? 'p-g' : 'p-a'}" style="flex:none">${r.on ? 'Activo' : 'Pendiente'}</span><button class="mu" style="padding:6px;flex:none" data-act="forgetRule" data-k="${esc(r.key)}" aria-label="Olvidar">${I('x', 17)}</button></div>`).join('')
        : `<div class="li"><div class="t"><span style="white-space:normal">${{ mail: 'Cambia un borrador antes de enviarlo o marca un correo como no importante.', uni: 'Cuando te den la nota de una entrega, apúntala: así afino la nota estimada.', money: 'Toca un movimiento para cambiar su categoría y lo recordará.', cal: 'Descarta los avisos detectados que no te interesen.' }[k]}</span></div></div>`}</div>`; };
    return `<div class="view sub">${V.nav('Ajustes', '#/ajustes', '')}
      <h1 class="lt">Memoria</h1>
      <div class="cd info"><div class="row">${I("spark", 17)}Aprenden contigo</div>
        <p style="font-size:15px">Los agentes se fijan en lo que <b>haces</b>: cómo cambias sus borradores, qué descartas, cómo clasificas tus gastos y qué nota sacas de verdad. Lo que ven ${Learn.MIN} veces lo aplican solos.</p>
        <div class="row sm" style="gap:14px;position:relative;color:var(--tx2)"><span><b style="font:500 20px var(--fd);color:var(--tx)">${on}</b> activas</span><span><b style="font:500 20px var(--fd);color:var(--tx)">${R.length - on}</b> aprendiendo</span></div></div>
      <div class="kick" style="margin:34px 0 4px">Enséñale algo</div>
      <form class="cd" style="padding:14px" data-act="addRuleForm">
        <div class="chips" style="margin:0 0 10px;padding:0">${Object.keys(Learn.AGENTS).map(k => `<button type="button" class="chip ${ruleAgent === k ? 'on' : ''}" data-act="ruleAgent" data-k="${k}"><span style="color:${AGC[k][1]}">${I(AGC[k][0], 13)}</span>${Learn.AGENTS[k]}</button>`).join('')}</div>
        <div class="row" style="gap:8px"><input name="t" maxlength="160" autocomplete="off" placeholder="${{ mail: 'Ej.: Trata de usted a los profesores', uni: 'Ej.: Cita siempre en APA 7', money: 'Ej.: Avísame si gasto más de 30 € en ocio en un día', cal: 'Ej.: No me pongas bloques de estudio los domingos' }[ruleAgent]}" style="flex:1;height:44px;border-radius:14px;background:var(--s2);border:.5px solid var(--hl);padding:0 14px;font-size:16px;outline:none;min-width:0"><button class="btn pri" style="width:44px;height:44px;padding:0;flex:none" aria-label="Añadir">${I('plus', 20, 2.2)}</button></div></form>
      ${['mail', 'uni', 'money', 'cal'].map(group).join('')}
      <div class="mu xs" style="text-align:center;margin:18px 10px 0;line-height:1.5">${I('lock', 11)} Se guarda en este iPhone. Cada vez que pides algo, la IA recibe esta lista y la sigue.</div>
    </div>`;
  };
  A.ruleAgent = el => { ruleAgent = el.dataset.k; App.render(); };
  A.addRuleForm = f => { const t = f.querySelector('input').value.trim(); if (!t) return; Store.update(s => Learn.addRule(s, ruleAgent, t)); UI.toast(`${Learn.AGENTS[ruleAgent]} lo tendrá en cuenta`, 'spark', 'var(--uni)'); App.render(); };
  A.forgetRule = async el => {
    const k = el.dataset.k, r = Learn.rules(S()).find(x => x.key === k); if (!r) return;
    if (!(await UI.confirmSheet({ icon: 'trash', color: 'var(--uni)', title: '¿Olvidar esto?', sub: r.text, ok: 'Olvidar', danger: true }))) return;
    Store.update(s => Learn.forget(s, k)); UI.toast('Olvidado', 'trash', 'var(--g)'); App.render();
  };


  /* ---------------- VOZ ---------------- */
  const SAMPLE = 'Hola. Mañana entregas el plan de segmentación de Marketing, y te deben 105,50 € de las clases. ¡A por ello!';
  A.voicePick = () => {
    const L = Voice.list().slice(0, 12), cur = Voice.current(), rate = S().settings.voiceRate || 1;
    const { el } = UI.sheet(`<div class="sh-h"><span class="ico" style="--c:var(--uni);width:46px;height:46px;border-radius:14px">${I('head', 21)}</span><div><b>Voz de MiCentro</b><span class="mu sm">Toca una para oírla y elegirla</span></div></div>
      <div class="cd list">${L.length ? L.map(v => `<div class="li tap" data-uri="${esc(v.voiceURI)}"><div class="t"><b style="font-weight:500">${esc(Voice.label(v))}</b><span>${Voice.quality(v)} · ${esc(v.lang)}</span></div>${cur && cur.voiceURI === v.voiceURI ? `<span style="color:var(--fin)">${I('check', 18)}</span>` : `<span class="mu">${I('play', 15)}</span>`}</div>`).join('') : '<div class="empty">Este navegador no tiene voces en español</div>'}</div>
      <div class="kick" style="margin:22px 0 8px">Velocidad</div>
      <div class="seg">${[[0.9, 'Pausada'], [1, 'Normal'], [1.1, 'Ágil']].map(([r, n]) => `<button class="${rate === r ? 'on' : ''}" data-rate="${r}">${n}</button>`).join('')}</div>
      <div class="cd" style="margin-top:14px;padding:13px 14px;font-size:13.5px;line-height:1.5"><b>Para que suene como una persona</b><br><span class="mu">Descarga gratis una voz mejor en el iPhone: <b style="color:var(--tx)">Ajustes → Accesibilidad → Contenido leído → Voces → Español (España)</b> y elige <b style="color:var(--tx)">Mónica</b> o <b style="color:var(--tx)">Marisol</b> en versión <b style="color:var(--tx)">Mejorada</b> o <b style="color:var(--tx)">Premium</b>. Después vuelve aquí: MiCentro la usará sola.</span></div>`);
    el.querySelectorAll('[data-uri]').forEach(r => r.onclick = () => {
      const v = L.find(x => x.voiceURI === r.dataset.uri); Store.update(s => (s.settings.voice = v.voiceURI));
      el.querySelectorAll('[data-uri]').forEach(x => { const on = x === r; x.lastElementChild.outerHTML = on ? `<span style="color:var(--fin)">${I('check', 18)}</span>` : `<span class="mu">${I('play', 15)}</span>`; });
      Voice.say(SAMPLE, { voice: v });
    });
    el.querySelectorAll('[data-rate]').forEach(b => b.onclick = () => { Store.update(s => (s.settings.voiceRate = +b.dataset.rate)); el.querySelectorAll('[data-rate]').forEach(x => x.classList.toggle('on', x === b)); Voice.say(SAMPLE); });
  };

  /* ---------------- NUBE ---------------- */
  V.nube = () => {
    const s = S(), c = s.cloud, ok = G.Cloud.ready(), P = s.pending || [], LOG = s.cloudLog || [];
    const NM = { correo: 'Correo', uni: 'Universidad', agenda: 'Agenda', dinero: 'Dinero', tarea: 'Tarea', apuntes: 'Apuntes', accion: 'Acción', manana: 'Resumen', archivo: 'Archivo', notas: 'Notas', limpiar: 'Limpieza de correo', asistente: 'Chat', app: 'Cambio en la app' };
    return `<div class="view sub">${V.nav('Ajustes', '#/ajustes', '')}
      <h1 class="lt">Nube</h1>
      <div class="cd info"><div class="row">${I("cloud", 17)}${ok ? 'Conectada' : 'Cómo funciona'}</div>
        <p style="font-size:14.5px">Cuando pides algo, la app deja un encargo en tu buzón privado de GitHub. Claude lo recoge, mira tu correo, Canvas o calendario y deja aquí la respuesta. Nada se envía sin que lo confirmes.</p></div>
      <div class="kick" style="margin:34px 0 4px">Conexión</div>
      <form class="cd" style="padding:14px" data-act="cloudSave">
        <label class="field"><span>Buzón (repositorio privado)</span><input name="repo" value="${esc(c.repo)}" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
        <label class="field"><span>Token de GitHub · solo de ese repositorio</span><input name="token" type="password" placeholder="${c.token ? 'Guardado en este iPhone · pega otro para cambiarlo' : 'github_pat_…'}" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
        <button class="btn full pri">${I('check', 18)}Probar y guardar</button>
        <div class="mu xs" style="margin-top:10px;line-height:1.5">${I('lock', 11)} El token se guarda solo en este iPhone. Créalo en GitHub → Settings → Developer settings → Fine-grained tokens, con acceso únicamente a <b>${esc(c.repo)}</b> y permisos <b>Contents</b> e <b>Issues</b> en lectura y escritura.</div>
      </form>
      ${s.demo && c.token ? `<button class="btn full" style="margin-top:12px" data-act="toggleDemo">Salir del modo demostración para usar la nube</button>` : ''}
      ${P.length ? `<div class="kick" style="margin:34px 0 4px">Trabajando ahora</div><div class="cd list">${P.map(p => `<div class="li"><span class="spin"></span><div class="t"><b style="font-weight:500">${esc(NM[p.agent] || p.agent)}${p.label ? ' · ' + esc(p.label) : ''}</b><span>Enviado ${esc(C.hhmm(p.at))}${p.issue ? ' · encargo #' + p.issue : ''}</span></div></div>`).join('')}</div>` : ''}
      <div class="kick" style="margin:34px 0 4px">Actividad</div>
      <div class="cd list">${LOG.length ? LOG.slice(0, 12).map(l => `<div class="li" style="align-items:flex-start"><span style="color:${l.ok ? 'var(--fin)' : 'var(--red)'};margin-top:2px">${I(l.ok ? 'check' : 'x', 16)}</span><div class="t"><b style="font-weight:500">${esc(NM[l.agent] || l.agent)} · ${esc(C.relDay(l.at))} ${C.hhmm(l.at)}</b><span style="white-space:normal">${esc(l.summary || (l.log || [])[0] || '')}</span></div></div>`).join('') : '<div class="empty">Aún no hay encargos</div>'}</div>
    </div>`;
  };
  A.cloudSave = async f => {
    const repo = f.querySelector('[name=repo]').value.trim().replace(/^https:\/\/github\.com\//, ''), tok = f.querySelector('[name=token]').value.trim();
    const prev = Object.assign({}, S().cloud);
    Store.update(s => { s.cloud.repo = repo; if (tok) s.cloud.token = tok; });
    try { await G.Cloud.test(); Store.update(s => Object.assign(s.connections, { gmail: true, canvas: true, calendar: true })); UI.toast('Conectado con tu buzón'); }
    catch (e) { Store.update(s => (s.cloud = prev)); UI.toast(e.status === 401 ? 'Ese token no es válido' : e.message, 'x', 'var(--red)'); return App.render(); }
    App.render();
    /* ¿iPhone recién instalado? si hay copia en la nube, ofrece recuperarla */
    const m = S().money, fresh = S().demo || (!m.updated && !m.movements.length && !m.owed.length);
    if (fresh) { try { const b = await G.Cloud.backupInfo(); if (b) { await new Promise(r => setTimeout(r, 500)); askRestore(b); } } catch (e) {} }
  };
})(window);
