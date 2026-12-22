/* MiCentro · Hoy, Correo, Universidad, Tarea, Apuntes, Plan de estudio, Tarjetas */
(function (G) {
  'use strict';
  const { I, esc } = UI, C = Core;
  const V = G.Views = G.Views || {}, A = G.Act = G.Act || {};
  const S = () => Store.s;
  const subj = id => { const x = S().subjects.find(k => k.id === String(id)); return x ? { id: x.id, name: C.tidy(x.name), color: x.color || '#8b7bff' } : { name: 'Universidad', color: '#8e8e93' }; };
  const nav = (back, href, title, right = '', color = 'var(--uni)') =>
    `<div class="nav" style="--c:${color}"><a class="bk" href="${href}">${back !== null ? I('back', 22) + esc(back) : ''}</a><span class="ttl">${esc(title)}</span><span class="r">${right}</span></div>`;
  V.nav = nav; V.subj = subj;
  /* cabecera de cada sección */
  V.head = (kick, title, right = '') => `<div class="top"><div class="grow"><div class="kick">${esc(kick)}</div><h1 class="lt">${esc(title)}</h1></div><div class="row acr">${right}</div></div>`;
  const CLOUD = { mail: 'correo', uni: 'uni', cal: 'agenda' };
  const busy = k => (S().pending || []).some(p => p.agent === CLOUD[k] && !p.chat);
  V.refresh = k => busy(k) ? `<span class="circ" role="status" aria-label="Actualizando"><span class="spin"></span></span>` : `<button class="circ" data-act="refresh" data-k="${k}" aria-label="Actualizar">${I('refresh', 18)}</button>`;
  V.fresh = k => { const l = S().agents[k].last; return busy(k) ? 'Actualizando…' : l ? `Actualizado ${C.relDay(l).toLowerCase()} ${C.hhmm(l)}` : 'Sin actualizar'; };
  /* trabajos largos en marcha */
  V.working = () => { const N = { tarea: 'Haciendo tu trabajo', apuntes: 'Creando apuntes', uni: 'Leyendo Canvas', correo: 'Leyendo tu correo', agenda: 'Leyendo tu calendario', archivo: 'Trayendo un archivo', notas: 'Leyendo tus notas', accion: 'Haciendo lo que has confirmado', limpiar: 'Buscando correos que sobran' }, P = (S().pending || []).filter(p => !p.chat);
    return P.length ? `<a class="cd row one busy" href="#/nube"><span class="spin"></span><div class="grow"><b>${esc(N[P[0].agent] || 'Trabajando')}${P.length > 1 ? ` y ${P.length - 1} más` : ''}</b><span>${esc(P[0].label && !/\./.test(P[0].label) ? P[0].label : 'Te aviso al terminar')}</span></div></a>` : ''; };
  /* agenda: lo que queda por venir (los eventos de todo el día de hoy también cuentan) */
  V.upcoming = () => { const now = new Date(); return S().events.filter(e => { const st = new Date(e.start), allDay = C.hhmm(st) === '00:00'; return allDay ? C.daysBetween(now, st) >= 0 : new Date(e.end || e.start) >= now; }).sort((a, b) => new Date(a.start) - new Date(b.start)); };
  /* la nube a veces manda la fecha en formato de máquina */
  V.when = t => /^\d{4}-\d\d-\d\d/.test(t || '') ? (C.daysBetween(t, new Date()) === 0 ? C.hhmm(t) : C.relDay(t.length === 10 ? t + 'T12:00:00' : t)) : t || '';
  V.evTime = e => C.hhmm(e.start) === '00:00' ? 'Todo el día' : C.hhmm(e.start);
  /* aviso de que un agente ha aprendido algo (sale después del aviso principal) */
  V.learned = list => { if (list && list.length) setTimeout(() => UI.toast('Aprendido: ' + list[0], 'spark', 'var(--uni)'), 1900); };

  /* ---------------- HOY ---------------- */
  function greeting() { const h = new Date().getHours(); return h < 6 ? 'Buenas noches' : h < 13 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches'; }
  function briefing() {
    const s = S(), now = new Date();
    const next = s.tasks.filter(t => t.status !== 'sent').sort((a, b) => new Date(a.due) - new Date(b.due))[0];
    const parts = [];
    if (next) { const n = C.daysBetween(now, next.due); parts.push(`${n < 0 ? 'Se te ha pasado la entrega de' : n === 0 ? 'Hoy entregas' : n === 1 ? 'Mañana entregas' : 'En ' + n + ' días entregas'} <b>${esc(subj(next.subject).name)}</b>.`); }
    if (s.mail.urgent.length) parts.push(`Tienes <b>${s.mail.urgent.length} correo${s.mail.urgent.length > 1 ? 's' : ''}</b> esperando respuesta`);
    const owed = s.money.owed.reduce((a, x) => a + C.owedTotal(x), 0);
    if (owed > 0) parts.push(`${s.mail.urgent.length ? 'y ' : 'Te '}deben <b>${C.money(owed, { cents: owed % 1 !== 0 })}</b> de clases.`);
    else if (s.mail.urgent.length) parts[parts.length - 1] += '.';
    const exam = s.events.filter(e => e.type === 'exam' && new Date(e.start) > now).sort((a, b) => new Date(a.start) - new Date(b.start))[0];
    if (!parts.length && exam) parts.push(`Tu próximo examen es <b>${esc(exam.title)}</b>, en ${C.daysBetween(now, exam.start)} días.`);
    return parts.join(' ') || 'Todo en orden. No tienes nada urgente hoy.';
  }
  V.briefing = briefing; V.greeting = greeting;
  /* el briefing contado como lo diría una persona */
  function spokenBrief() {
    const s = S(), now = new Date(), out = [`${greeting()}.`];
    const evToday = s.events.filter(e => new Date(e.start) >= now && C.daysBetween(now, e.start) === 0).sort((a, b) => new Date(a.start) - new Date(b.start));
    out.push(evToday.length ? `Hoy te queda${evToday.length > 1 ? 'n' : ''} ${evToday.length === 1 ? 'una cosa' : evToday.length + ' cosas'} en la agenda. Lo siguiente es ${evToday[0].title.replace(' · ', ' con ')}, a las ${C.hhmm(evToday[0].start)}.` : 'Hoy no tienes nada más en la agenda.');
    const next = s.tasks.filter(t => t.status !== 'sent').sort((a, b) => new Date(a.due) - new Date(b.due))[0];
    if (next) { const n = C.daysBetween(now, next.due); out.push(`${n <= 0 ? 'Hoy' : n === 1 ? 'Mañana' : 'Dentro de ' + n + ' días'} tienes la entrega de ${subj(next.subject).name}: ${next.title.charAt(0).toLowerCase() + next.title.slice(1)}.${next.status === 'review' ? ' Ya está hecha, solo falta que la revises.' : ''}`); }
    const u = s.mail.urgent;
    if (u.length) out.push(`Tienes ${u.length === 1 ? 'un correo' : u.length + ' correos'} esperando respuesta: ${u.map(x => x.from).join(' y ')}. Te he dejado ${u.length === 1 ? 'el borrador listo' : 'los borradores listos'}.`);
    const owed = s.money.owed.reduce((a, x) => a + C.owedTotal(x), 0);
    if (owed > 0) out.push(`Y te deben ${C.money(owed, { cents: owed % 1 !== 0 })} de las clases.`);
    const exam = s.events.filter(e => e.type === 'exam' && new Date(e.start) > now).sort((a, b) => new Date(a.start) - new Date(b.start))[0];
    if (exam) out.push(`Para el ${exam.title.charAt(0).toLowerCase() + exam.title.slice(1)} quedan ${C.daysBetween(now, exam.start)} días.`);
    out.push(u.length || next ? 'Eso es todo. ¡A por ello!' : 'Todo en orden. Disfruta del día.');
    return out.join(' ');
  }
  V.spokenBrief = spokenBrief;
  A.speakBrief = async el => {
    if (!('speechSynthesis' in window)) return UI.toast('Tu navegador no puede leer en voz alta', 'x', 'var(--red)');
    if (Voice.speaking) { Voice.stop(); return App.render(); }
    const v = Voice.current();
    const txt = el && el.classList.contains('btn'); if (el) { el.classList.add('live'); el.innerHTML = txt ? `${I('x', 14)}Parar` : I('stop', 17); }
    if (v) UI.toast(`Te lo cuenta ${Voice.label(v)}${Voice.quality(v) !== 'Estándar' ? ' · ' + Voice.quality(v) : ''}`, 'head', 'var(--uni)');
    await Voice.say(spokenBrief());
    if (el && el.isConnected) { el.classList.remove('live'); el.innerHTML = txt ? `${I('play', 14)}Escuchar` : I('head', 18); }
  };

  /* agentes: en modo demostración se simula; con la nube configurada se llama de verdad */
  const AG = {
    mail: { name: 'Correo', color: 'var(--mail)', conn: 'gmail', go: '#/correo', steps: ['Leyendo correos nuevos', 'Ordenando por importancia', 'Redactando respuestas', 'Pasando fechas a la agenda'] },
    uni: { name: 'Universidad', color: 'var(--uni)', conn: 'canvas', go: '#/uni', steps: ['Entrando en Canvas', 'Revisando tareas y fechas', 'Buscando material nuevo', 'Leyendo mensajes'] },
    money: { name: 'Dinero', color: 'var(--fin)', conn: 'bank', go: '#/dinero', steps: ['Revisando tus gastos', 'Comparando con tus límites', 'Revisando suscripciones'] },
  };
  const WAIT = { mail: 'Leyendo tu correo. Tarda menos de un minuto', uni: 'Recorriendo todas tus asignaturas. Tarda 1 o 2 minutos', cal: 'Leyendo tu calendario. Tarda menos de un minuto' };
  A.refresh = async el => {
    const k = el.dataset.k, s = S();
    const ag = Object.assign({ wait: WAIT[k] }, AG[k] || { name: 'Agenda', color: 'var(--cal)', conn: 'calendar', go: '#/agenda', steps: ['Leyendo tu Google Calendar', 'Buscando fechas en el correo'] });
    if (busy(k)) return UI.toast('Ya lo estoy mirando', 'clock', 'var(--g)');
    if (!s.demo && !G.Cloud.ready()) return V.connectSheet(ag.conn);
    const mode = await G.Cloud.run(k, ag);
    if (mode === 'queued') { Store.update(x => { x.agents[k].on = true; x.connections[ag.conn] = true; }); return App.render(); }
    let hid = 0;
    Store.update(x => { x.agents[k].on = true; x.agents[k].last = new Date().toISOString(); hid = Learn.triage(x) + Learn.cleanDetected(x); });
    if (hid) setTimeout(() => UI.toast(`He apartado ${hid} aviso${hid > 1 ? 's' : ''} que sueles ignorar`, 'check', 'var(--uni)'), 900);
    App.render();
  };

  /* ---------------- ORIGINAL desplegable (correo, mensaje, enunciado) ----------------
     Se abre y se cierra al tocarlo. El contenido completo lo deja la nube en el buzón
     (original/…html) y solo se descarga al abrirlo. Se pinta en un marco aislado: sin scripts. */
  const ORIG = { mail: 'Ver correo', msg: 'Ver mensaje', task: 'Ver enunciado' };
  V.orig = (kind, x) => `<div class="orig" data-act="noop"><button class="orig-t" data-act="toggleOrig" data-kind="${kind}" data-id="${esc(x.id)}">${I(kind === 'task' ? 'doc' : 'mail', 14)}<span>${ORIG[kind]}</span><i class="orig-c">${I('chev', 13)}</i></button></div>`;
  const findOrig = (kind, id) => { const s = S(); return kind === 'mail' ? s.mail.urgent.concat(s.mail.fyi).find(m => (m.id || m.title) === id) : kind === 'msg' ? s.messages.find(m => m.id === id) : s.tasks.find(t => t.id === id); };
  const origFallback = (kind, x) => {
    const row = (k, v) => v ? `<tr><td style="color:#6e6e73;padding:2px 12px 2px 0;vertical-align:top">${k}</td><td>${esc(v)}</td></tr>` : '';
    if (kind === 'mail') return `<table>${row('De', x.from)}${row('Asunto', x.subject || x.title)}${row('Cuándo', x.time)}</table><hr><p style="white-space:pre-wrap">${esc(x.body || x.preview || x.sub || '')}</p>`;
    if (kind === 'msg') return `<table>${row('De', x.from)}${row('Cuándo', x.time)}</table><hr><p style="white-space:pre-wrap">${esc(x.text || '')}</p>`;
    return `<h2 style="font-size:19px;margin:0 0 8px">${esc(x.title)}</h2><table>${row('Entrega', x.due ? C.dueLabel(x.due) : '')}${row('Formato', x.format)}</table>${(x.tags || []).length ? `<p>${x.tags.map(esc).join(' · ')}</p>` : ''}<p style="color:#6e6e73">El enunciado completo aparece cuando el agente de la Uni revise Canvas.</p>`;
  };
  const origDoc = V.safeDoc = body => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https: data:; style-src 'unsafe-inline' https:; font-src https: data:">
    <base target="_blank"><style>html{-webkit-text-size-adjust:100%}body{margin:14px;font:15px/1.5 -apple-system,system-ui,sans-serif;color:#1c1c1e;background:#fff;overflow-wrap:anywhere}img,video{max-width:100%!important;height:auto!important}table{max-width:100%!important}pre{white-space:pre-wrap}a{color:#0a64d6}hr{border:0;border-top:1px solid #e5e5ea;margin:12px 0}</style></head><body>${body}</body></html>`;
  A.noop = () => {};
  A.toggleOrig = async el => {
    const box = el.parentElement, open = box.classList.toggle('on');
    const old = box.querySelector('.orig-b'); if (old) old.remove();
    el.querySelector('span').textContent = open ? 'Ocultar' : ORIG[el.dataset.kind];
    if (!open) return;
    const x = findOrig(el.dataset.kind, el.dataset.id); if (!x) return;
    const b = document.createElement('div'); b.className = 'orig-b';
    b.innerHTML = '<div class="row mu sm" style="padding:10px 2px"><span class="spin"></span>Abriendo…</div>';
    box.appendChild(b);
    let html = null;
    if (x.orig && G.Cloud.ready()) { try { html = await G.Cloud.file(x.orig); } catch (e) {} }
    if (!box.classList.contains('on') || !b.isConnected) return;
    const fr = document.createElement('iframe');
    fr.title = ORIG[el.dataset.kind]; fr.setAttribute('sandbox', 'allow-same-origin allow-popups allow-popups-to-escape-sandbox');
    fr.className = 'orig-f';
    const fit = () => { try { fr.style.height = Math.min(Math.max(fr.contentDocument.documentElement.scrollHeight, 80), 2400) + 'px'; } catch (e) {} };
    fr.onload = () => { fit(); setTimeout(fit, 400); setTimeout(fit, 1500); };
    fr.srcdoc = origDoc(html || origFallback(el.dataset.kind, x));
    b.innerHTML = ''; b.appendChild(fr);
    if (!html && x.orig && G.Cloud.ready()) b.insertAdjacentHTML('afterbegin', '<div class="mu xs" style="padding:0 2px 8px">No encontré el original completo; te enseño lo que tengo.</div>');
  };

  /* ---------------- CORREO ---------------- */
  V.correo = () => {
    const s = S(), m = s.mail;
    if (!s.demo && !s.connections.gmail) return `<div class="view">${V.head('', 'Correo')}${V.connectEmpty('gmail')}</div>`;
    const learned = Learn.rules(s).filter(x => x.agent === 'mail');
    const tips = [m.urgent[0] && `¿Qué le contesto a ${m.urgent[0].from.split(' ')[0]}?`, 'Borra la publicidad', 'Escribe un correo a un profesor', 'Resume lo importante de esta semana', 'Busca un correo'].filter(Boolean);
    return `<div class="view chatty">
      ${V.head(V.fresh('mail'), 'Correo', `<button class="circ" data-act="compose" aria-label="Escribir un correo">${I('edit', 18)}</button>${V.refresh('mail')}`)}
      ${m.urgent.length ? `<div class="sec">Te esperan<span>${m.urgent.length}</span></div><div class="cd list">${m.urgent.map(x => `<div class="li tap top-a" data-act="openDraft" data-id="${esc(x.id)}" data-key="${esc(x.id)}">
        <span class="av" style="--c:${x.hue ? x.hue[0] : '#ff6b57'}">${esc(x.ini || x.from.slice(0, 1))}</span>
        <div class="t"><div class="row"><b class="grow">${esc(x.from)}</b><span class="mu xs">${esc(V.when(x.time))}</span></div><span class="l1">${esc(x.subject)}</span><span class="l2">${esc(x.preview)}</span>
        <div class="row wrap"><span class="pill p-m">${I('check', 11)}Respuesta lista</span>${V.orig('mail', x)}</div></div></div>`).join('')}</div>`
        : `<div class="cd ok">${I('check', 20)}<div><b>Nadie espera respuesta</b><span>${m.unread ? `Tienes ${m.unread} sin leer, ninguno urgente` : 'Bandeja al día'}</span></div></div>`}
      ${V.cleanCard()}
      ${m.fyi.length ? `<div class="sec">Para que lo sepas</div><div class="cd list">${m.fyi.map(f => `<div class="li top-a" data-key="${esc(f.id || f.title)}"><span class="ico s" style="--c:${f.color}">${I(f.icon, 17)}</span><div class="t"><b class="w2">${esc(f.title)}</b><span class="l2">${esc(f.sub)}</span>${V.orig('mail', Object.assign({}, f, { id: f.id || f.title }))}</div><button class="tb" data-act="mailTrash" data-id="${esc(f.id || f.title)}" aria-label="Borrar">${I('trash', 17)}</button></div>`).join('')}</div>` : ''}
      ${learned.length ? `<a class="cd tap row one" href="#/memoria"><span class="ico s" style="--c:var(--uni)">${I('spark', 17)}</span><div class="grow"><b>He aprendido ${learned.length} cosa${learned.length > 1 ? 's' : ''} de ti</b><span>${esc(learned[0].text)}</span></div><span class="ch">${I('chev', 15)}</span></a>` : ''}
      ${V.chatThread('mail')}
      ${V.chatBar('mail', tips)}
    </div>`;
  };
  A.openDraft = el => {
    const x = S().mail.urgent.find(m => m.id === el.dataset.id); if (!x) return;
    const { el: sh } = UI.sheet(`<div class="sh-h"><span class="ico" style="--c:var(--mail);width:46px;height:46px;border-radius:14px">${I('edit', 21)}</span><div><b>Respuesta a ${esc(x.from)}</b><span class="mu sm">Escrita por el agente · puedes cambiarla</span></div></div>
      <label class="field"><span>Para</span><input name="to" value="${esc(x.to)}"></label>
      <label class="field"><span>Asunto</span><input name="sub" value="Re: ${esc(x.subject)}"></label>
      <label class="field"><span>Mensaje</span><textarea name="body">${esc(x.draft)}</textarea></label>
      <button class="btn full" style="background:var(--mail);color:#fff" data-k="send">${I('send', 18)}Revisar y enviar</button>
      <div class="row" style="gap:10px;margin-top:10px"><button class="btn full" style="flex:1;height:48px;font-size:15px" data-k="later">Dejar para luego</button><button class="btn full" style="flex:1;height:48px;font-size:15px;color:#ff9a8a" data-k="meh">No es importante</button></div>
      <button class="btn full" style="margin-top:10px;height:48px;font-size:15px;color:#ff9a8a" data-k="del">${I('trash', 16)}Borrar el correo</button>
      <div class="mu xs" style="text-align:center;margin-top:10px">${I('spark', 11)} Lo que cambies aquí le enseña a escribir como tú</div>`);
    sh.querySelector('[data-k=del]').onclick = async () => { UI.close(); await new Promise(r => setTimeout(r, 380)); A.mailTrash({ dataset: { id: x.id } }); };
    sh.querySelector('[data-k=later]').onclick = () => UI.close();
    sh.querySelector('[data-k=meh]').onclick = () => { let l; Store.update(s => { l = Learn.notImportant(s, x); Learn.triage(s); }); UI.close(); UI.toast('Apartado de urgentes', 'tray', 'var(--g)'); V.learned(l); App.render(); };
    sh.querySelector('[data-k=send]').onclick = async () => {
      const body = sh.querySelector('[name=body]').value, to = sh.querySelector('[name=to]').value, sub = sh.querySelector('[name=sub]').value;
      if (!(await V.sendMail({ to, subject: sub, body, threadId: x.threadId || x.id }))) return;
      let l; Store.update(s => { l = Learn.draftSent(s, x, x.draft, body); s.mail.urgent = s.mail.urgent.filter(m => m.id !== x.id); Learn.triage(s); });
      V.learned(l); App.render();
    };
  };

  /* ---------------- UNIVERSIDAD ---------------- */
  let uniTab = 'tareas', uniSubj = 'all';
  A.uniTab = el => { uniTab = el.dataset.v; App.render(); };
  A.uniSubj = el => { uniSubj = el.dataset.v; App.render(); window.scrollTo({ top: 0 }); };
  V.showGrades = () => { uniTab = 'notas'; };
  A.uniFiles = () => { uniTab = 'material'; uniSubj = 'all'; if (location.hash === '#/uni') App.render(); else location.hash = '#/uni'; };
  const due = t => { const u = C.urgency(t.due); return `<span class="pill ${u === 'late' || u === 'r' ? 'p-r' : u === 'a' ? 'p-a' : ''}">${u === 'late' ? 'Vencida' : esc(C.dueLabel(t.due))}</span>`; };
  const taskCard = t => `<div class="cd tk" data-key="${esc(t.id)}" style="--c:${subj(t.subject).color}">
      <div class="row"><span class="sj grow">${esc(subj(t.subject).name)}</span>${due(t)}</div><b class="tt">${esc(t.title)}</b>
      ${t.format ? `<div class="mu sm">${esc(t.format)}</div>` : ''}${V.orig('task', t)}
      ${t.status === 'working' ? `<div class="btn full work"><span class="spin"></span>La IA está con ella. Te aviso</div>` : t.status === 'review' ? `<a class="btn full pri" href="#/tarea/${esc(t.id)}">${I('check', 18)}Lista. Revisar y entregar</a>`
        : `<div class="row two-b"><button class="btn pri" data-act="doTask" data-id="${esc(t.id)}">Hacerla con IA</button><button class="btn" data-act="tutorTask" data-id="${esc(t.id)}">Ayúdame yo</button></div>`}</div>`;
  A.taskSheet = el => { const t = S().tasks.find(x => x.id === el.dataset.id); if (t) UI.sheet(taskCard(t)); };
  A.tutorTask = el => { const t = S().tasks.find(x => x.id === el.dataset.id); if (!t) return; UI.close(); V.askChat('uni', `Quiero hacer yo la tarea «${t.title}» de ${subj(t.subject).name}. Explícame qué piden, hazme un esquema por pasos y dime qué archivos de clase me sirven. No me la hagas entera.`); };
  V.uni = () => {
    const s = S();
    if (!s.demo && !s.connections.canvas) return `<div class="view">${V.head('', 'Universidad')}${V.connectEmpty('canvas')}</div>`;
    if (uniSubj !== 'all' && !s.subjects.some(x => x.id === uniSubj)) uniSubj = 'all';
    const f = x => uniSubj === 'all' || x.subject === uniSubj, name = uniSubj === 'all' ? '' : subj(uniSubj).name;
    const tasks = s.tasks.filter(t => t.status !== 'sent' && f(t)).sort((a, b) => new Date(a.due) - new Date(b.due));
    const unread = s.messages.filter(m => m.unread).length, nTask = s.tasks.filter(t => t.status !== 'sent').length;
    let body = '';
    if (uniTab === 'tareas') {
      body = tasks.length ? tasks.map(taskCard).join('') : `<div class="cd ok">${I('check', 20)}<div><b>${name ? 'Nada pendiente aquí' : 'Todo entregado'}</b><span>Cuando un profesor ponga una tarea, saldrá aquí</span></div></div>`;
      const exam = V.upcoming().find(e => e.type === 'exam');
      if (exam) body += `<a class="cd tap row one" href="#/estudio"><span class="ico s" style="--c:var(--cal)">${I('cards', 17)}</span><div class="grow"><b>${esc(exam.title)}</b><span>${esc(C.daysBetween(new Date(), exam.start) === 0 ? 'Es hoy' : 'Quedan ' + C.daysBetween(new Date(), exam.start) + ' días')}</span></div><span class="ch">${I('chev', 15)}</span></a>`;
      const sent = s.tasks.filter(t => t.status === 'sent' && f(t) && t.result);
      if (sent.length) body += `<div class="sec">Entregadas</div><div class="cd list">${sent.map(t => `<div class="li tap" data-go="#/tarea/${esc(t.id)}"><i class="vbar" style="background:${subj(t.subject).color}"></i><div class="t"><b>${esc(t.title)}</b><span>Estimada ${String(t.result.grade).replace('.', ',')}${t.real != null ? ' · real ' + String(t.real).replace('.', ',') : ''}</span></div>${t.real != null ? `<span class="pill ${t.real >= t.result.grade ? 'p-g' : 'p-a'}">${t.real >= t.result.grade ? '+' : ''}${String(Math.round((t.real - t.result.grade) * 10) / 10).replace('.', ',')}</span>` : `<button class="pill p-v" data-act="realGrade" data-id="${esc(t.id)}">Poner nota</button>`}</div>`).join('')}</div>`;
    } else if (uniTab === 'notas') body = V.grades();
    else if (uniTab === 'material') body = V.files(uniSubj);
    else {
      const msgs = s.messages.filter(f);
      body = msgs.length ? `<div class="cd list">${msgs.map(m => `<div class="li top-a" data-key="${esc(m.id)}"><i class="vbar" style="background:${subj(m.subject).color}"></i><div class="t"><div class="row"><b class="grow">${esc(m.from)}</b><span class="mu xs">${esc(V.when(m.time))}</span></div>${m.subject && uniSubj === 'all' ? `<span class="l1">${esc(subj(m.subject).name)}</span>` : ''}<span class="l3">${esc(m.text)}</span><div class="row wrap">${V.orig('msg', m)}${m.conversationId ? `<button class="orig-t" data-act="replyMsg" data-id="${esc(m.id)}">${I('send', 13)}Responder</button>` : ''}</div></div></div>`).join('')}</div>`
        : `<div class="cd empty">${I('mail', 26)}<b>Sin mensajes</b>Aquí salen los avisos y mensajes de tus profesores.</div>`;
    }
    const rec = s.materials.find(m => m.isNew && f(m)) || s.materials.find(f);
    const tips = [tasks[0] ? `¿Qué me piden en «${tasks[0].title}»?` : '¿Qué tengo que entregar?', rec && `Resúmeme «${rec.title.replace(/\.\w+$/, '')}»`, `Hazme 5 preguntas de examen${name ? ' de ' + name : ''}`].filter(Boolean);
    return `<div class="view chatty">
      ${V.head(V.fresh('uni'), 'Universidad', V.refresh('uni'))}
      <div class="seg">${[['tareas', 'Tareas', nTask], ['notas', 'Notas', (s.gradeNews || []).length], ['material', 'Archivos', 0], ['mensajes', 'Avisos', unread]].map(([v, t, n]) => `<button class="${uniTab === v ? 'on' : ''}" data-act="uniTab" data-v="${v}" aria-pressed="${uniTab === v}">${t}${n ? `<i>${n}</i>` : ''}</button>`).join('')}</div>
      ${s.subjects.length && uniTab !== 'notas' ? `<div class="chips"><button class="chip ${uniSubj === 'all' ? 'on' : ''}" data-act="uniSubj" data-v="all">Todas</button>${s.subjects.map(x => { const j = subj(x.id); return `<button class="chip ${uniSubj === x.id ? 'on' : ''}" data-act="uniSubj" data-v="${esc(x.id)}"><span class="dot" style="background:${j.color}"></span><span class="nm">${esc(j.name)}</span></button>`; }).join('')}</div>` : ''}
      <div class="stack">${body}</div>
      ${V.chatThread('uni')}
      ${V.chatBar('uni', tips)}</div>`;
  };
  A.doTask = async el => {
    const id = el.dataset.id, t = S().tasks.find(x => x.id === id); if (!t) return;
    if (t.status === 'working') return UI.toast('Ya está con ella. Te aviso al terminar', 'clock', 'var(--uni)');
    UI.close();
    if (!(await UI.confirmSheet({ icon: 'spark', color: 'var(--uni)', title: '¿Que la haga la IA?', sub: t.title, note: 'Leerá los archivos de la asignatura. No se entrega nada hasta que tú lo confirmes.', ok: 'Sí, que la haga' }))) return;
    await new Promise(r => setTimeout(r, 380));
    const mode = await G.Cloud.run('task', { name: 'Tarea', wait: 'Leyendo el enunciado y los archivos. Tarda unos minutos', color: 'var(--uni)', steps: ['Leyendo el enunciado y la rúbrica', 'Buscando en tus apuntes y el temario', 'Redactando el trabajo', 'Un segundo revisor lo corrige', 'Preparando el PDF'] }, { task: id, courseId: t.courseId, assignmentId: t.assignmentId }, t.title);
    if (mode === 'queued') { Store.update(s => (s.tasks.find(k => k.id === id).status = 'working')); return App.render(); }
    Store.update(s => { const x = s.tasks.find(k => k.id === id); x.status = 'review';
      if (!x.result) x.result = { grade: 8.1, label: 'Notable', rubric: [['Contenido', 3.3, 4], ['Estructura', 2.4, 3], ['Presentación', 1.6, 2], ['Fuentes', .8, 1]],
        reqs: [['Responde a todo el enunciado', 'Completo', true], ['Formato pedido', x.format.split('·')[0].trim(), true], ['Fuentes citadas', 'APA', true]], done: 'Trabajo completo siguiendo el enunciado y la rúbrica de Canvas.', file: { name: 'entrega.pdf', pages: 3, words: 980 } }; });
    location.hash = '#/tarea/' + id;
  };
  A.makeNotes = async el => {
    const id = el.dataset.id, m = S().materials.find(x => x.id === id); if (!m) return;
    const mode = await G.Cloud.run('notes', { name: 'Apuntes', wait: 'Leyendo el archivo entero para hacer los apuntes', color: 'var(--uni)', steps: ['Leyendo el documento entero', 'Sacando las ideas clave', 'Creando esquemas y ejemplos', 'Generando tarjetas y test'] }, { material: id, fileId: m.fileId, courseId: m.courseId || +m.subject }, m.title);
    if (mode === 'queued') { Store.update(s => (s.materials.find(x => x.id === id).working = true)); return App.render(); }
    Store.update(s => { s.materials.find(x => x.id === id).notes = true; });
    UI.toast('Apuntes creados'); App.render();
  };
  A.replyMsg = el => {
    const m = S().messages.find(x => x.id === el.dataset.id);
    const { el: sh } = UI.sheet(`<div class="sh-h"><span class="ico" style="--c:var(--uni);width:46px;height:46px;border-radius:14px">${I('user', 21)}</span><div><b>Responder a ${esc(m.from)}</b><span class="mu sm">Mensaje de Canvas</span></div></div>
      <div class="quote" style="--c:var(--uni)">${esc(m.text)}</div>
      <label class="field"><span>Tu respuesta</span><textarea name="body" style="min-height:110px">${m.from.startsWith('Grupo') ? '¡Yo me encargo de las conclusiones! Os paso un borrador el martes.' : 'Gracias por el aviso, lo tengo en cuenta.'}</textarea></label>
      <button class="btn full" style="background:var(--uni);color:#fff" data-k="send">${I('send', 18)}Revisar y enviar</button>`);
    sh.querySelector('[data-k=send]').onclick = async () => {
      const body = sh.querySelector('textarea').value; UI.close(); await new Promise(r => setTimeout(r, 380));
      if (!(await UI.confirmSheet({ title: '¿Envío este mensaje?', sub: `A ${m.from} · por Canvas`, quote: body, color: 'var(--uni)', note: 'Nada sale sin que pulses Enviar', ok: 'Enviar ahora' }))) return;
      const sent = await G.Cloud.action('canvas.message', { conversationId: m.conversationId, body });
      Store.update(s => (s.messages.find(x => x.id === m.id).unread = false)); UI.toast(sent ? 'Enviando por Canvas…' : 'Enviado (demostración)'); App.render();
    };
  };

  /* ---------------- TAREA (revisión) ---------------- */
  V.tarea = id => {
    const t = S().tasks.find(x => x.id === id); if (!t || !t.result) return V.notFound();
    const r = Object.assign({}, t.result, { grade: Learn.adjustGrade(S(), t.result.grade) }), bias = Learn.gradeBias(S()), pct = r.grade / 10, circ = 2 * Math.PI * 42;
    const okN = r.reqs.filter(q => q[2]).length;
    return `<div class="view sub" style="padding-bottom:calc(var(--sbm) + 110px)">${nav('Uni', '#/uni', 'Revisión')}
      <div class="mu sm" style="margin:6px 4px 10px">${esc(subj(t.subject).name)}${t.status === 'sent' ? ' · entregada' : ' · ' + esc(C.dueLabel(t.due))}</div><h1 class="h2">${esc(t.title)}</h1>
      <div class="cd" style="padding:18px">
        <div class="row" style="gap:18px"><svg width="100" height="100" viewBox="0 0 100 100" class="svg"><defs><linearGradient id="gr" x1="0" x2="1"><stop offset="0" stop-color="#30d158"/><stop offset="1" stop-color="#7ff0c0"/></linearGradient></defs><circle cx="50" cy="50" r="42" fill="none" stroke="#2a2a31" stroke-width="9"/><circle cx="50" cy="50" r="42" fill="none" stroke="url(#gr)" stroke-width="9" stroke-linecap="round" stroke-dasharray="${(circ * pct).toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 50 50)"/><text x="50" y="55" text-anchor="middle" font-size="27" font-weight="700" fill="#fff" font-family="-apple-system,Segoe UI">${String(r.grade).replace('.', ',')}</text><text x="50" y="72" text-anchor="middle" font-size="11" fill="#8e8e93" font-family="-apple-system,Segoe UI">de 10</text></svg>
        <div><div class="kick" style="font-size:11.5px">Nota estimada</div><b style="font:700 20px var(--fd)">${esc(r.label)}</b><p class="mu" style="font-size:12.5px;line-height:1.4;margin:4px 0 8px">${bias ? `Ajustada con tus notas reales (${bias > 0 ? '+' : ''}${String(bias).replace('.', ',')}).` : 'Un segundo revisor la corrige con la rúbrica de Canvas.'}</p><span class="pill p-a">No es la nota oficial</span></div></div>
        <div style="margin-top:16px;display:grid;gap:9px;font-size:13.5px">${r.rubric.map(x => `<div style="display:grid;grid-template-columns:128px 1fr 52px;gap:10px;align-items:center"><span style="color:#d1d1d6">${esc(x[0])}</span><div class="bar"><i style="width:${x[1] / x[2] * 100}%;background:#30d158"></i></div><b style="text-align:right;font-weight:600">${String(x[1]).replace('.', ',')}<span class="mu">/${x[2]}</span></b></div>`).join('')}</div></div>
      <div class="sec">Requisitos cumplidos<span>${okN} de ${r.reqs.length}</span></div>
      <div class="cd list">${r.reqs.map(q => `<div class="li" style="min-height:46px"><span style="width:22px;height:22px;border-radius:50%;display:grid;place-items:center;flex:none;background:${q[2] ? 'rgba(48,209,88,.18)' : 'rgba(255,179,64,.18)'};color:${q[2] ? '#5fe07f' : '#ffc266'}">${q[2] ? I('check', 13, 2.6) : '<b style="font-size:13px">!</b>'}</span><div class="t"><b style="font:500 14.5px var(--f)">${esc(q[0])}</b></div><span class="xs" style="color:${q[2] ? 'var(--g)' : '#ffc266'}">${esc(q[1])}</span></div>`).join('')}</div>
      <div class="sec">Enunciado<span>Tal cual en Canvas</span></div>
      <div class="cd" style="padding:12px 14px">${V.orig('task', t)}</div>
      <div class="sec">Lo que ha hecho</div>
      <div class="cd" style="font-size:14.5px;line-height:1.5;color:#d1d1d6">${esc(r.done)}</div>
      ${(t.result.sources || []).length ? `<div class="sec">Archivos que ha leído<span>${t.result.sources.length}</span></div><div class="cd list">${t.result.sources.map(x => `<div class="li tap" data-act="fileSheet" data-id="${esc(x.id)}"><span class="ico s" style="--c:var(--uni)">${I('doc', 16)}</span><div class="t"><b>${esc(x.title)}</b><span class="l2">${esc(x.use || '')}</span></div><span class="ch">${I('chev', 15)}</span></div>`).join('')}</div>` : ''}
      <div class="sec">El documento</div>
      <div class="cd" style="padding:12px 14px"><div class="row tap" style="gap:13px" data-act="previewDoc" data-id="${t.id}">${V.kindBadge(r.file)}<div class="grow" style="min-width:0"><b style="font:600 15px var(--f);display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(r.file.name)}</b><div class="mu sm">${esc(V.kindName(r.file))}${r.file.slides ? ` · ${r.file.slides} diapositivas` : r.file.pages ? ` · ${r.file.pages} páginas` : ''}${r.file.words ? ` · ${Number(r.file.words).toLocaleString('es-ES')} palabras` : ''}</div></div></div>
        <div class="row" style="gap:8px;margin-top:12px"><button class="btn full" style="flex:1;height:44px;font-size:14.5px" data-act="previewDoc" data-id="${t.id}">${I('doc', 16)}Vista previa</button><button class="btn full" style="flex:1;height:44px;font-size:14.5px" data-act="openDoc" data-id="${t.id}">${I('share', 16)}Abrir en ${esc(V.kindName(r.file))}</button></div></div>
      ${t.status === 'sent' ? '' : `<div class="dock"><button class="btn full" style="flex:1" data-act="improveTask" data-id="${t.id}">Mejorar</button><button class="btn full pri" style="flex:1.6" data-act="submitTask" data-id="${t.id}">Entregar en Canvas</button></div>`}</div>`;
  };
  A.previewDoc = async el => {
    const t = S().tasks.find(x => x.id === el.dataset.id);
    if (G.Cloud.ready() && t.result.file && t.result.file.path) return V.docSheet(t.result.file);
    UI.sheet(`<div style="background:#fff;color:#1c1c1e;border-radius:14px;padding:26px 22px;font:15px/1.6 Georgia,serif;min-height:420px"><h2 style="font:700 20px Georgia,serif;margin-bottom:12px">${esc(t.title)}</h2><b>1. Análisis del mercado</b><p style="margin:8px 0 14px">${esc(t.result.done)}</p>${'<p style="height:8px;background:#e5e5ea;margin:10px 0;border-radius:4px"></p>'.repeat(9)}<p class="mu xs" style="font-family:var(--f);margin-top:16px">Vista previa · el documento completo se abrirá aquí cuando la nube esté conectada</p></div>`);
  };
  A.improveTask = async el => {
    const id = el.dataset.id;
    const t0 = S().tasks.find(x => x.id === id);
    const mode = await G.Cloud.run('task', { name: 'Mejorando', color: 'var(--uni)', steps: ['Revisando lo que falta', 'Completando la referencia APA', 'Volviendo a corregir'] }, { task: id, improve: true, courseId: t0.courseId, assignmentId: t0.assignmentId });
    if (mode === 'queued') { Store.update(s => (s.tasks.find(x => x.id === id).status = 'working')); location.hash = '#/uni'; return; }
    Store.update(s => { const r = s.tasks.find(x => x.id === id).result; r.reqs.forEach(q => { q[2] = true; if (q[1] === '1 por completar') q[1] = 'Completo'; }); r.rubric[r.rubric.length - 1][1] = r.rubric[r.rubric.length - 1][2]; r.grade = Math.min(10, Math.round(r.rubric.reduce((a, x) => a + x[1], 0) * 10) / 10); r.label = r.grade >= 9 ? 'Sobresaliente' : r.grade >= 7 ? 'Notable alto' : 'Aprobado'; });
    UI.toast('Tarea mejorada'); App.render();
  };
  A.openDoc = el => { const t = S().tasks.find(x => x.id === el.dataset.id); if (t && t.result && t.result.file) V.openFile(t.result.file); };
  A.submitTask = async el => {
    const t = S().tasks.find(x => x.id === el.dataset.id);
    if (!(await UI.confirmSheet({ icon: 'send', color: 'var(--uni)', title: '¿Entrego esta tarea?', sub: `${subj(t.subject).name} · se subirá a Canvas`, quote: `${t.result.file.name} · ${V.kindName(t.result.file)}\nNota estimada: ${String(t.result.grade).replace('.', ',')}`, note: 'Después no se puede deshacer desde aquí', ok: 'Sí, entregar' }))) return;
    await new Promise(r => setTimeout(r, 380));
    if (!(await UI.confirmSheet({ icon: 'lock', color: 'var(--uni)', title: 'Confirmación final', sub: 'Segunda comprobación antes de subirla', ok: 'Entregar ahora' }))) return;
    const sent = await G.Cloud.action('canvas.submit', { task: t.id, courseId: t.courseId, assignmentId: t.assignmentId, path: t.result.file.path });
    Store.update(s => (s.tasks.find(x => x.id === t.id).status = 'sent'));
    UI.toast(sent ? 'Entregando en Canvas… te aviso' : 'Entregada (demostración)'); location.hash = '#/uni';
  };

  A.realGrade = el => {
    const t = S().tasks.find(x => x.id === el.dataset.id);
    const { el: sh } = UI.sheet(`<div class="sh-h"><span class="ico" style="--c:var(--uni);width:46px;height:46px;border-radius:14px">${I('cap', 21)}</span><div><b>Nota real · ${esc(t.title)}</b><span class="mu sm">La estimada fue ${String(t.result.grade).replace('.', ',')}. Con esto afino las próximas.</span></div></div>
      <label class="field"><span>Nota oficial (0 a 10)</span><input name="g" inputmode="decimal" placeholder="Ej.: 7,5"></label>
      <button class="btn full" style="background:var(--uni);color:#fff" data-k="ok">${I('check', 18)}Guardar</button>`);
    sh.querySelector('[data-k=ok]').onclick = () => {
      const g = parseFloat(sh.querySelector('[name=g]').value.replace(',', '.'));
      if (!(g >= 0 && g <= 10)) return UI.toast('Pon una nota entre 0 y 10', 'x', 'var(--red)');
      let l; Store.update(s => { s.tasks.find(x => x.id === t.id).real = g; l = Learn.realGrade(s, t.result.grade, g); });
      UI.close(); UI.toast('Nota guardada'); V.learned(l); App.render();
    };
  };

  /* ---------------- APUNTES ---------------- */
  const NOTES = [
    ['La idea en 1 minuto', 'Un contraste de hipótesis es un método para decidir, con datos, si una afirmación sobre la población se sostiene o no. Siempre hay riesgo de equivocarse, y ese riesgo se controla de antemano.'],
    ['Hipótesis y errores', 'La <b>hipótesis nula H₀</b> es lo que se da por bueno; la <b>alternativa H₁</b>, lo que quieres demostrar. Al decidir puedes cometer dos errores distintos.'],
    ['Estadístico de contraste', 'Es un número calculado con la muestra que mide cuánto se alejan los datos de lo que esperarías si H₀ fuera cierta. Cuanto más extremo, más pruebas contra H₀.'],
    ['El p-valor', 'Es la probabilidad de obtener un resultado igual o más extremo que el tuyo <i>si H₀ fuera cierta</i>. Si p < α, rechazas H₀.'],
  ];
  V.apuntes = id => {
    const m = S().materials.find(x => x.id === id); if (!m) return V.notFound();
    if (m.notesPath && G.Cloud.ready()) {
      setTimeout(() => G.Cloud.file(m.notesPath).then(h => { const f = document.getElementById('ap-frame'); if (f && !f.srcdoc) f.srcdoc = V.safeDoc(h || '<p>No encuentro los apuntes.</p>'); }).catch(() => UI.toast('No pude abrir los apuntes', 'x', 'var(--red)')), 0);
      return `<div class="view sub" style="padding:0 16px">${nav('Uni', '#/uni', 'Apuntes', `<a href="#/tarjetas">Tarjetas</a>`)}<iframe id="ap-frame" title="Apuntes" sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox" class="ap"></iframe></div>`;
    }
    const sec = n => `<div id="ap${n}" style="font:700 12px var(--f);letter-spacing:1px;color:#6c5ce7;margin-top:28px">APARTADO ${n + 1} DE ${NOTES.length}</div><h1>${NOTES[n][0]}</h1>`;
    return `<div class="view sub" style="padding:0 16px"><div class="paper">
      <div class="nav"><a class="bk" href="#/uni">${I('back', 22)}${esc(subj(m.subject).name)}</a><span class="ttl" style="font-size:16px">${esc(m.title.split('·')[0])}</span><span class="r" style="font:600 16px Georgia,serif">Aa</span></div>
      <div style="padding-top:6px"><span class="pill" style="background:#ece9fb;color:#5b47e0">${I('doc', 12)}Fuente: ${esc(m.kind)} de Canvas · ${m.pages} págs</span></div>
      ${sec(0)}<p>${NOTES[0][1]}</p>
      ${sec(1)}<p>${NOTES[1][1]}</p>
      <div class="callout"><b style="display:block;margin-bottom:3px">Piénsalo como un juicio</b>H₀ es “inocente”: solo se rechaza si las pruebas son muy fuertes.</div>
      <div style="display:grid;grid-template-columns:86px 1fr 1fr;gap:3px;margin:18px 0 6px;font:600 12.5px var(--f);text-align:center">
        <span></span><span style="padding:7px;color:#6e6e73">H₀ cierta</span><span style="padding:7px;color:#6e6e73">H₀ falsa</span>
        <span style="padding:11px 0;text-align:left;color:#6e6e73">Rechazo</span><span style="background:#ffe3dd;border-radius:10px 4px 4px 4px;padding:11px 4px;color:#b3261e">Error tipo I · α</span><span style="background:#dcf5e6;border-radius:4px 10px 4px 4px;padding:11px 4px;color:#1d7a46">Acierto</span>
        <span style="padding:11px 0;text-align:left;color:#6e6e73">No rechazo</span><span style="background:#dcf5e6;border-radius:4px 4px 4px 10px;padding:11px 4px;color:#1d7a46">Acierto</span><span style="background:#ffe3dd;border-radius:4px 4px 10px 4px;padding:11px 4px;color:#b3261e">Error tipo II · β</span></div>
      <svg viewBox="0 0 340 120" style="width:100%;margin-top:6px"><path d="M10 105 C95 105 120 14 170 14 S245 105 330 105" fill="none" stroke="#6c5ce7" stroke-width="2.5"/><path d="M262 105 L262 82 C285 98 300 104 330 105Z" fill="#ff7a66" opacity=".75"/><line x1="10" x2="330" y1="105" y2="105" stroke="#c9c6bc"/><text x="258" y="72" font-size="12" font-family="-apple-system,Segoe UI" fill="#b3261e">rechazo (α)</text></svg>
      ${sec(2)}<p>${NOTES[2][1]}</p>
      ${sec(3)}<p>${NOTES[3][1]}</p>
      <div style="background:#fff;border:1px solid #e3dfd4;border-radius:16px;padding:16px;font:15px var(--f);margin-top:18px"><b>Comprueba</b><p style="font:15px var(--f);margin:8px 0">Si p = 0,02 y α = 0,05, ¿qué haces?</p>
        <button class="qz" data-act="quiz" data-ok="0" style="display:block;width:100%;text-align:left;padding:11px;border:1px solid #ddd;border-radius:10px;margin-bottom:8px;color:#1c1c1e">No rechazo H₀</button>
        <button class="qz" data-act="quiz" data-ok="1" style="display:block;width:100%;text-align:left;padding:11px;border:1px solid #ddd;border-radius:10px;color:#1c1c1e">Rechazo H₀</button></div>
      <div style="background:#fff4d9;border-radius:14px;padding:14px 16px;font:15px/1.5 var(--f);margin-top:14px;color:#5a4410"><b>Ojo en el examen:</b> “no rechazar” no significa que H₀ sea verdadera.</div>
      </div>
      <div class="tool"><button data-act="apIndex">${I('list', 19)}Índice</button><a href="#/tarjetas" style="display:grid;justify-items:center;gap:2px;color:#6c5ce7;text-decoration:none">${I('spark', 19)}Test</a><a href="#/tarjetas" style="display:grid;justify-items:center;gap:2px;color:inherit;text-decoration:none">${I('cards', 19)}Tarjetas</a><button data-act="apRead">${I('head', 19)}Escuchar</button><button data-act="print">${I('share', 19)}PDF</button></div></div>`;
  };
  A.quiz = el => { el.parentElement.querySelectorAll('.qz').forEach(b => { b.style.background = ''; b.style.borderColor = '#ddd'; }); const ok = el.dataset.ok === '1'; el.style.background = ok ? '#dcf5e6' : '#ffe3dd'; el.style.borderColor = ok ? '#2ea878' : '#e0574a'; el.textContent = el.textContent.replace(/ [✓✗]$/, '') + (ok ? ' ✓' : ' ✗'); };
  A.apIndex = () => { const { el } = UI.sheet(`<div class="sh-h"><b>Índice</b></div><div class="cd list">${NOTES.map((n, i) => `<div class="li tap" data-n="${i}"><span class="pill p-v">${i + 1}</span><div class="t"><b>${n[0]}</b></div></div>`).join('')}</div>`); el.querySelectorAll('[data-n]').forEach(r => r.onclick = () => { UI.close(); document.getElementById('ap' + r.dataset.n).scrollIntoView({ behavior: 'smooth' }); }); };
  A.apRead = () => { if (!('speechSynthesis' in window)) return; if (Voice.speaking) { Voice.stop(); return UI.toast('Lectura parada', 'x', 'var(--g)'); } const t = [...document.querySelectorAll('.paper h1,.paper p,.paper .callout')].map(e => e.textContent.trim().replace(/([^.!?])$/, '$1.')).join(' '); Voice.say(t); UI.toast('Leyendo en voz alta · toca otra vez para parar', 'head', 'var(--uni)'); };
  A.print = () => window.print();

  /* ---------------- PLAN DE ESTUDIO ---------------- */
  A.planStudy = () => V.askChat('cal', 'Hazme un plan de estudio para mi próximo examen usando los huecos libres de mi agenda');
  V.estudio = () => {
    const s = S(), st = s.study;
    const exam = s.events.filter(e => e.type === 'exam' && new Date(e.start) > new Date()).sort((a, b) => new Date(a.start) - new Date(b.start))[0];
    if (!st.topics.length) {
      const exs = V.upcoming().filter(e => e.type === 'exam'), bl = V.upcoming().filter(e => e.type === 'study').slice(0, 5), now = new Date();
      return `<div class="view sub">${nav('Uni', '#/uni', 'Estudio')}
        ${exs.length ? `<div class="sec">Exámenes</div><div class="cd list">${exs.map(e => { const n = C.daysBetween(now, e.start); return `<div class="li tap" data-act="evDetail" data-id="${esc(e.id)}"><span class="day"><small>${n === 0 ? 'hoy' : 'días'}</small><b>${n === 0 ? '!' : n}</b></span><div class="t"><b class="w2">${esc(e.title)}</b><span>${esc(C.dayMonth(e.start))} · ${esc(V.evTime(e))}</span></div></div>`; }).join('')}</div>`
          : `<div class="cd empty">${I('cal', 28)}<b>Sin exámenes a la vista</b>Cuando tengas uno en la agenda, saldrá aquí con la cuenta atrás.</div>`}
        ${bl.length ? `<div class="sec">Tus ratos de estudio</div><div class="cd list">${bl.map(e => `<div class="li tap" data-act="evDetail" data-id="${esc(e.id)}"><i class="vbar" style="background:${V.evColor(e)}"></i><div class="t"><b>${esc(e.title)}</b><span>${esc(C.relDay(e.start))} · ${esc(V.evTime(e))}</span></div></div>`).join('')}</div>` : ''}
        <div class="sec">Repasar</div><div class="cd list">
          <a class="li tap" href="#/tarjetas"><span class="ico s" style="--c:var(--uni)">${I('cards', 17)}</span><div class="t"><b>Tarjetas</b><span>${s.cards.length ? s.cards.length + ' para repasar' : 'Se crean solas al hacer apuntes de un archivo'}</span></div><span class="ch">${I('chev', 15)}</span></a>
          <button class="li tap" data-act="planStudy"><span class="ico s" style="--c:var(--cal)">${I('cal', 17)}</span><span class="t"><b>Hazme un plan de estudio</b><span>Mira tus huecos y propone los días</span></span><span class="ch">${I('chev', 15)}</span></button></div></div>`;
    }
    if (!exam) return `<div class="view sub">${nav('Uni', '#/uni', 'Estudio')}<div class="cd empty">${I('cal', 28)}<b>Sin exámenes a la vista</b>Añade uno en la agenda y te preparo el plan.</div></div>`;
    const ok = st.topics.filter(t => t === 'ok').length, pct = st.topics.length ? Math.round((ok + st.topics.filter(t => t === 'weak').length * .4) / st.topics.length * 100) : 0;
    const col = { ok: '#30d158', weak: '#ffb340', new: '#3a3a42' };
    const mins = st.today.reduce((a, x) => a + (+(x.sub.match(/(\d+) min/) || [0, 0])[1]), 0);
    return `<div class="view sub">${nav('Uni', '#/uni', 'Plan de estudio')}
      <div class="cd" style="margin-top:8px;padding:18px;">
        <div class="row" style="justify-content:space-between"><span class="pill" style="background:rgba(90,200,250,.16);color:#7fd6ff">${esc(exam.title.replace(/^Examen de /, ''))} · ${esc(C.dayMonth(exam.start))}</span><span class="mu sm">${C.daysBetween(new Date(), exam.start)} días</span></div>
        <div class="row" style="align-items:flex-end;margin:14px 0 8px"><b style="font:700 40px/1 var(--fd);letter-spacing:-1.4px">${pct} %</b><span class="mu" style="font-size:13.5px;padding-bottom:5px">preparado · ${pct >= 60 ? 'vas bien' : 'hay que apretar'}</span></div>
        <div class="bar" style="height:8px"><i style="width:${pct}%;background:var(--fin)"></i></div>
        <div class="row" style="gap:4px;margin-top:14px">${st.topics.map((t, i) => `<div style="flex:1;text-align:center"><div style="height:26px;border-radius:7px;background:${col[t]}"></div><span class="xs mu">T${i + 1}</span></div>`).join('')}</div>
        <div class="mu xs" style="margin-top:8px">Verde: dominado · ámbar: flojo · gris: sin ver</div></div>
      <div class="sec">Hoy · ${Math.floor(mins / 60)} h ${mins % 60} min<span>${st.today.length} sesiones</span></div>
      <div style="display:grid;gap:10px">${st.today.map((x, i) => `<a class="cd tap row" style="padding:13px 14px;gap:12px" href="${x.go}"><span class="ico" style="--c:${x.color}">${I(x.icon, 18)}</span><div class="grow"><b style="font:600 14.5px var(--f)">${esc(x.title)}</b><div class="mu xs" style="font-size:12.5px">${esc(x.sub)}</div></div>${i === 0 ? '<span class="btn w sm">Empezar</span>' : `<span class="pill">${esc(x.time)}</span>`}</a>`).join('')}</div>
    </div>`;
  };

  /* ---------------- TARJETAS ---------------- */
  let ci = 0, flipped = false, score = { ok: 0, bad: 0 };
  V.tarjetas = () => {
    const cards = S().cards;
    if (!cards.length) return `<div class="view sub">${nav('', '#/estudio', 'Tarjetas')}<div class="cd empty" style="margin-top:12px">${I('cards', 28)}<b>Aún no hay tarjetas</b>Se crean solas al hacer apuntes de un tema.</div></div>`;
    if (ci >= cards.length) return `<div class="view sub">${nav('', '#/estudio', 'Tarjetas')}<div class="cd empty" style="margin-top:20px;padding:40px 20px"><div style="font:700 48px var(--fd);color:var(--fin)">${score.ok}/${cards.length}</div><b>Sesión terminada</b>Las que fallaste volverán antes. ¡Buen trabajo!<div style="margin-top:20px"><button class="btn w" data-act="cardsAgain">Repetir</button> <a class="btn" href="#/estudio">Volver al plan</a></div></div></div>`;
    const c = cards[ci];
    return `<div class="view sub">${nav('', '#/estudio', 'Tarjetas', `<span class="mu" style="font:500 15px var(--f)">${ci + 1} / ${cards.length}</span>`)}
      <div class="bar" style="margin:6px 4px 0"><i style="width:${ci / cards.length * 100}%;background:var(--uni)"></i></div>
      <div class="flash" data-act="flip"><div class="back1"></div><div class="back2"></div><div class="front">
        <span class="pill p-v" style="align-self:flex-start">Pregunta</span>
        <b style="font:700 25px/1.3 var(--fd);letter-spacing:-.4px;margin-top:22px">${esc(c.q)}</b>
        ${flipped ? `<div style="margin-top:auto;padding-top:20px;border-top:1px dashed rgba(255,255,255,.15)"><span class="pill p-g">Respuesta</span><p style="font-size:16.5px;line-height:1.5;margin-top:10px;color:#e5e5ea">${esc(c.a)}</p><div class="mu xs row" style="gap:5px;margin-top:10px">${I('doc', 12)}${esc(c.src)}</div></div>`
          : `<div style="margin-top:auto;text-align:center" class="mu sm">Toca para ver la respuesta</div>`}</div></div>
      ${flipped ? `<div class="mu sm" style="text-align:center;margin:18px 0 12px">¿Cómo de bien te la sabías?</div>
      <div class="rate"><button style="background:rgba(255,69,58,.16);color:#ff7a70" data-act="rate" data-v="0">Otra vez<small>1 min</small></button><button style="background:rgba(255,179,64,.16);color:#ffc266" data-act="rate" data-v="1">Difícil<small>10 min</small></button><button style="background:rgba(48,209,88,.15);color:#5fe07f" data-act="rate" data-v="2">Bien<small>1 día</small></button><button style="background:rgba(90,200,250,.15);color:#7fd6ff" data-act="rate" data-v="3">Fácil<small>4 días</small></button></div>` : ''}
    </div>`;
  };
  A.flip = () => { if (!flipped) { flipped = true; App.render(); } };
  A.rate = el => { (+el.dataset.v >= 2 ? score.ok++ : score.bad++); ci++; flipped = false; App.render(); };
  A.cardsAgain = () => { ci = 0; flipped = false; score = { ok: 0, bad: 0 }; App.render(); };
  V.resetCards = () => { ci = 0; flipped = false; score = { ok: 0, bad: 0 }; };
})(window);
