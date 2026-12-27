/* MiCentro · Inicio: lo que necesita tu atención, lo próximo y cómo vas.
   Lo que está vacío no se enseña. */
(function (G) {
  'use strict';
  const { I, esc } = UI, C = Core, V = G.Views, A = G.Act;
  const S = () => Store.s;
  let more = false;
  A.briefMore = () => { more = !more; App.render(); };
  /* Tu día en órbita: 24 horas en un anillo, con el mediodía arriba. Los arcos son lo que tienes hoy y la esfera, la hora que es. */
  const RR = 132, at = (h, r = RR) => { const a = (h / 24 * 360 + 180) * Math.PI / 180; return [150 + r * Math.sin(a), 150 - r * Math.cos(a)]; };
  const arc = (h1, h2) => { const [x1, y1] = at(h1), [x2, y2] = at(h2); return `M${x1.toFixed(1)} ${y1.toFixed(1)}A${RR} ${RR} 0 ${h2 - h1 > 12 ? 1 : 0} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`; };
  const hr = d => { d = new Date(d); return d.getHours() + d.getMinutes() / 60; };
  const inH = ms => { const m = Math.max(1, Math.round(ms / 6e4)), h = Math.floor(m / 60); return m < 60 ? `En ${m} min` : `En ${h} h${m % 60 && h < 6 ? ' ' + m % 60 + ' min' : ''}`; };
  V.orbit = (now, next) => {
    const today = S().events.filter(e => C.daysBetween(now, e.start) === 0 && C.hhmm(e.start) !== '00:00'), h = hr(now), e = next.find(x => C.hhmm(x.start) !== '00:00') || next[0];
    const st = e && new Date(e.start), live = e && st <= now && C.hhmm(st) !== '00:00', dd = e ? C.daysBetween(now, st) : 0;
    const when = !e ? '' : live ? 'Ahora mismo' : dd === 0 ? (C.hhmm(st) === '00:00' ? 'Hoy' : inH(st - now)) : C.relDay(st);
    const sub = !e ? '' : live ? (e.end ? 'hasta las ' + C.hhmm(e.end) : '') : [C.hhmm(st) === '00:00' ? '' : C.hhmm(st), e.place].filter(Boolean).join(', ');
    const ticks = Array.from({ length: 48 }, (_, i) => { const H = i / 2, near = Math.min(H % 6, 6 - H % 6) <= .5; if (near) return ''; const [x1, y1] = at(H, RR - 15), [x2, y2] = at(H, RR - (H % 1 ? 18 : 21)); return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke-opacity="${H <= h ? .5 : .22}"/>`; }).join('');
    const arcs = today.map(x => { const a = hr(x.start), b = Math.min(23.95, Math.max(a + .5, x.end && C.daysBetween(x.start, x.end) === 0 ? hr(x.end) : a + 1)); return `<path d="${arc(a, b)}" stroke-opacity="${b < h ? .38 : 1}"/>`; }).join('');
    return `<div class="orbit"><a href="#/agenda" aria-label="Tu día: ${today.length} evento${today.length === 1 ? '' : 's'}"><svg viewBox="0 0 300 300" aria-hidden="true"><defs><radialGradient id="sph" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#ffd2a3"/><stop offset=".3" stop-color="#ff9c43"/><stop offset=".75" stop-color="#f26c0c"/><stop offset="1" stop-color="#b64700"/></radialGradient></defs>
      <circle cx="150" cy="150" r="${RR}" class="o-t"/><path d="${arc(0, Math.max(.05, h))}" class="o-p"/><g class="o-k">${ticks}</g><g class="o-e">${arcs}</g>
      <g class="o-s" style="--a:${(h / 24 * 360).toFixed(1)}deg"><circle cx="150" cy="${150 + RR}" r="21" class="o-g"/><circle cx="150" cy="${150 + RR}" r="12.5" fill="url(#sph)"/></g></svg>${[[0, '0'], [6, '6'], [12, '12'], [18, '18']].map(([H, t]) => `<i class="h${H}">${t}</i>`).join('')}</a>
      ${e ? `<button class="o-c" data-act="evDetail" data-id="${esc(e.id)}"><small>${esc(when)}</small><b>${esc(e.title.replace(' · ', ', '))}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</button>` : `<button class="o-c" data-act="newEvent"><small>Sin planes</small><b>Día libre</b><span>Añadir algo</span></button>`}</div>`;
  };
  /* línea pequeña del saldo */
  const spark = h => { const a = Math.min(...h), z = Math.max(...h), P = h.map((v, i) => `${(i / (h.length - 1) * 160).toFixed(1)} ${(40 - (v - a) / (z - a || 1) * 34).toFixed(1)}`); return `<svg class="spk" viewBox="0 0 160 46" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="sp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--acc)" stop-opacity=".3"/><stop offset="1" stop-color="var(--acc)" stop-opacity="0"/></linearGradient></defs><path d="M${P.join('L')}L160 46L0 46Z" fill="url(#sp)"/><path class="ln" pathLength="1" d="M${P.join('L')}" fill="none" stroke="var(--acc)" stroke-width="2.2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>`; };
  const tile = (href, cls, label, num, foot, extra = '') => `<a class="cd tap tile ${cls}" href="${href}"><span class="lb">${label}</span><b class="big">${num}</b><span class="tr">${foot}</span>${extra}</a>`;

  V.panel = () => {
    const s = S(), m = s.money, now = new Date(), next = V.upcoming().slice(0, 4);
    const owed = m.owed.reduce((a, x) => a + C.owedTotal(x), 0), debtors = m.owed.filter(x => C.owedTotal(x) > 0);
    const lim = m.budgets.reduce((a, b) => a + b.limit, 0), spent = m.budgets.reduce((a, b) => a + b.spent, 0), used = lim ? spent / lim : 0;
    const f = C.monthForecast(m), hasMoney = s.demo || !!m.updated;
    const tasks = s.tasks.filter(t => t.status !== 'sent').sort((a, b) => new Date(a.due) - new Date(b.due));
    const text = s.brief && C.daysBetween(s.brief.at, now) === 0 ? esc(s.brief.text.replace(/^\s*(buenos días|buenas tardes|buenas noches|hola)[^.!:]{0,30}[.!:]\s*/i, '')) : V.briefing();
    const long = text.replace(/<[^>]+>/g, '').length > 190;
    const [e0, c0] = C.money(m.balance).split(',');

    /* solo lo que pide hacer algo */
    const todo = [];
    if (!s.demo && !s.cloud.token) todo.push([`data-go="#/nube"`, 'cloud', 'var(--uni)', 'Conecta tu nube', 'Pega tu token para leer correo, Canvas y calendario']);
    tasks.filter(t => t.status === 'review').forEach(t => todo.push([`data-go="#/tarea/${esc(t.id)}"`, 'check', 'var(--fin)', 'Trabajo listo para revisar', t.title, `${String(t.result.grade).replace('.', ',')}`]));
    tasks.filter(t => t.status !== 'review' && C.daysBetween(now, t.due) <= 7).slice(0, 3).forEach(t => todo.push([`data-act="taskSheet" data-id="${esc(t.id)}"`, 'cap', V.subj(t.subject).color, t.title, V.subj(t.subject).name, C.relDay(t.due), C.urgency(t.due)]));
    (s.gradeNews || []).slice(0, 3).forEach(n => todo.push([`data-go="#/notas/${esc(n.course)}"`, 'chart', V.subj(n.course).color, 'Nota nueva: ' + G.Grades.show(n.grade, 2), `${C.calm(n.name)} · ${V.subj(n.course).name}`]));
    s.mail.urgent.slice(0, 3).forEach(x => todo.push([`data-act="openDraft" data-id="${esc(x.id)}"`, 'mail', 'var(--mail)', x.from, x.subject, 'Responder']));
    if (s.detected.length) todo.push([`data-go="#/agenda"`, 'cal', 'var(--cal)', s.detected.length === 1 ? s.detected[0].title : `${s.detected.length} fechas detectadas`, '¿Lo añado a tu agenda?']);
    m.subs.filter(x => C.daysBetween(now, C.nextCharge(x.day)) <= 1).forEach(x => todo.push([`data-go="#/limites"`, 'repeat', 'var(--fin)', `${x.name} se cobra ${C.relDay(C.nextCharge(x.day)).toLowerCase()}`, 'Suscripción', C.money(x.amount)]));
    if (!hasMoney) todo.push([`data-act="editBalance"`, 'wallet', 'var(--fin)', 'Pon tu saldo', 'Para calcular cómo llegas a fin de mes']);

    const files = V.usable().filter(x => x.isNew).slice(0, 3), ui = s.ui || {}, hide = ui.hide || [], h0 = m.history.length > 1 ? m.history[0] : null, dif = h0 ? (m.balance - h0) / Math.abs(h0 || 1) * 100 : 0;
    const wait = s.mail.urgent.length, exam = V.upcoming().find(e => e.type === 'exam'), dx = exam ? C.daysBetween(now, exam.start) : 0, near = tasks.filter(t => C.daysBetween(now, t.due) <= 7).length;
    const deb = owed ? `<a class="cd tap row one" href="#/deben"><span class="bdg">${I('user', 16)}</span><div class="grow"><b>Te deben ${C.money(owed, { cents: owed % 1 !== 0 })}</b><span>${esc(debtors.map(x => x.student).join(', '))}</span></div><span class="ch">${I('chev', 15)}</span></a>` : '';
    const nb = (s.notes || []).map(n => [n, G.Notes.progress(n, (s.noteData || {})[n.id])]).filter(x => x[1].next).sort((a, b) => b[1].done - a[1].done)[0];
    const B = {
      resumen: () => `<div class="brief${more || !long ? ' all' : ''}"><p>${text}</p>${long ? `<button data-act="briefMore">${more ? 'Ver menos' : 'Seguir leyendo'}</button>` : ''}</div>`,
      cifras: () => { const pc = Math.abs(dif).toFixed(1).replace('.', ','), over = used > .85; return `<div class="bento">
        ${hasMoney ? tile('#/dinero', 'b-m', 'Saldo', `<span data-count="${m.balance}" data-fmt="big">${e0}<small>,${c0}</small></span>`, h0 && Math.abs(dif) >= .1 ? `${I(dif > 0 ? 'up' : 'down', 12, 2.4)}${pc} % en ${m.history.length} días` : 'Lo que tienes ahora', m.history.length > 2 ? spark(m.history) : '') : tile('#/dinero', 'b-m', 'Saldo', '—', 'Toca para ponerlo')}
        ${tile('#/correo', wait ? 'b-w' : 'b-e', 'Correo', String(wait), wait ? 'esperan respuesta' : 'Nadie espera')}
        ${exam ? tile('#/estudio', 'b-x', 'Examen', dx === 0 ? 'Hoy' : `${dx} <small>día${dx === 1 ? '' : 's'}</small>`, esc(exam.title.replace(/^(Examen|Final)( de)? /i, ''))) : tile('#/uni', 'b-x', 'Entregas', String(tasks.length), near ? `${near} esta semana` : 'Nada esta semana')}
        ${hasMoney && lim ? `<a class="cd tap b-g" href="#/limites"><div class="row"><span class="lb grow">Gastado este mes</span><span class="mu sm">de ${C.money(lim, { cents: false })}</span></div><div class="row b-r"><b class="big">${C.money(spent, { cents: false })}</b><div class="split grow">${m.budgets.filter(b => b.spent > 0).map(b => `<i style="flex:${(b.spent / Math.max(lim, spent) * 100).toFixed(1)};background:${UI.soft(b.color)}"></i>`).join('')}<i style="flex:${Math.max(0, 100 - used * 100).toFixed(1)}"></i></div><span class="${over ? 'p-a' : 'mu'} sm">${Math.round(used * 100)} %</span></div></a>` : ''}</div>`; },
      hoy: () => todo.length ? `<div class="sec">Para hoy<span>${todo.length}</span></div><div class="cd list todo">${todo.map(([at, ic, c, t, sub, tag, urg]) => `<div class="li tap" ${at}><span class="bdg" style="--c:${c}">${I(ic, 18)}</span><div class="t"><b class="w2">${esc(t)}</b><span>${esc(sub)}</span></div>${tag ? `<span class="tag ${urg === 'r' || urg === 'late' ? 'r' : urg === 'a' ? 'a' : ''}">${esc(tag)}</span>` : ''}</div>`).join('')}</div>` : `<div class="cd ok">${I('check', 20)}<div><b>Nada pendiente hoy</b><span>Si algo necesita tu atención, saldrá aquí</span></div></div>`,
      proximo: () => `<div class="sec">Lo próximo<a href="#/agenda">Agenda</a></div>
        ${next.length ? `<div class="cd list">${next.map(e => { const d = new Date(e.start), n = C.daysBetween(now, d); return `<div class="li tap" data-act="evDetail" data-id="${esc(e.id)}"><span class="day"><small>${n === 0 ? 'Hoy' : C.DIA3[d.getDay()]}</small><b>${d.getDate()}</b></span><i class="vbar" style="background:${V.evColor(e)}"></i><div class="t"><b>${esc(e.title)}</b><span>${esc([V.evTime(e), e.place].filter(Boolean).join(' · '))}</span></div></div>`; }).join('')}</div>`
          : `<div class="cd flat">Nada en la agenda. <button data-act="newEvent">Añadir algo</button></div>`}`,
      apuntes: () => nb ? `<a class="cd tap row one" href="#/leer/${esc(nb[0].id)}/${esc(nb[1].next.id)}"><span class="bdg">${I('play', 15)}</span><div class="grow"><b>Sigue con ${esc(nb[0].title)}</b><span>${esc([nb[1].next.n, nb[1].next.title].filter(Boolean).join(' '))}</span></div><span class="mu sm">${nb[1].pct} %</span></a>` : '',
      dinero: () => deb,
      archivos: () => files.length ? `<div class="sec">Nuevo en Canvas<button data-act="uniFiles">Archivos</button></div><div class="cd list">${files.map(x => V.fileRow(x, V.subj(x.subject).name)).join('')}</div>` : '',
    };
    return `<div class="view chatty">
      ${V.head(C.longDate(now), V.greeting(), `<button class="circ" data-act="speakBrief" aria-label="Escuchar el resumen">${I('head', 18)}</button><a class="circ" href="#/ajustes" aria-label="Ajustes">${I('gear', 19)}</a>`, V.orbit(now, next), 'casa')}
      ${s.demo ? `<a href="#/ajustes" class="pill p-v" style="margin-top:4px">Datos de ejemplo. Toca para salir</a>` : ''}
      ${V.working()}
      ${(ui.home || Object.keys(B)).filter(k => B[k] && !hide.includes(k)).map(k => B[k]()).join('\n')}
      ${V.chatThread('home')}
      ${V.chatBar('home', ['¿Qué hago primero hoy?', 'Apunta 12 € en comida', 'Pon Dinero lo primero', 'Hazme apuntes de un tema'])}
    </div>`;
  };
})(window);
