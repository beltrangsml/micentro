/* MiCentro · Inicio: lo que necesita tu atención, lo próximo y cómo vas.
   Lo que está vacío no se enseña. */
(function (G) {
  'use strict';
  const { I, esc } = UI, C = Core, V = G.Views, A = G.Act;
  const S = () => Store.s;
  let more = false;
  A.briefMore = () => { more = !more; App.render(); };
  /* cifra con icono, tendencia y flecha */
  const tile = (href, ic, label, num, trend, tone = '', tic = '') => `<a class="cd tap tile${label === 'Saldo' ? ' hero' : ''}" href="${href}"><span class="row"><span class="bdg">${I(ic, 16)}</span><span class="lb">${label}</span></span><b class="big">${num}</b><span class="tr ${tone}">${tic ? I(tic, 15, 2) : ''}${trend}</span></a>`;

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
      cifras: () => `<div class="tiles">
        ${hasMoney ? tile('#/dinero', 'wallet', 'Saldo', `<span data-count="${m.balance}" data-fmt="big">${e0}<small>,${c0}</small></span>`, h0 && Math.abs(dif) >= .1 ? `${dif > 0 ? '+' : '−'}${Math.abs(dif).toFixed(1).replace('.', ',')} % en ${m.history.length} días` : 'Lo que tienes ahora', h0 && Math.abs(dif) >= .1 ? (dif > 0 ? 'up' : 'dn') : '', h0 && Math.abs(dif) >= .1 ? (dif > 0 ? 'trend' : 'fall') : '') : tile('#/dinero', 'wallet', 'Saldo', '—', 'Toca para ponerlo')}
        ${hasMoney && lim ? tile('#/limites', 'bag', 'Gastado', C.money(spent, { cents: false }), `${Math.round(used * 100)} % del límite`, used > .85 ? 'dn' : '', used > .85 ? 'trend' : '') : tile('#/uni', 'cap', 'Entregas', String(tasks.length), near ? `${near} esta semana` : 'Nada esta semana', near ? 'dn' : 'up')}
        ${tile('#/correo', 'mail', 'Correo', String(wait), wait ? 'esperan respuesta' : 'Nadie espera', wait ? 'dn' : 'up', wait ? '' : 'check')}
        ${exam ? tile('#/estudio', 'flag', 'Examen', dx === 0 ? 'Hoy' : `${dx} <small>día${dx === 1 ? '' : 's'}</small>`, esc(exam.title.replace(/^(Examen|Final)( de)? /i, '')), dx <= 7 ? 'dn' : '') : tile('#/agenda', 'cal', 'Hoy', String(s.events.filter(e => C.daysBetween(now, e.start) === 0).length), 'en tu agenda')}</div>`,
      hoy: () => todo.length ? `<section class="cd al"><div class="hd"><b>Para hoy</b><span>Lo que necesita algo de ti</span></div>${todo.map(([at, ic, c, t, sub, tag, urg]) => `<div class="al-i tap" ${at}><div class="row"><b class="grow w2">${esc(t)}</b>${tag ? `<span class="tag ${urg === 'r' || urg === 'late' ? 'r' : urg === 'a' ? 'a' : ''}">${esc(tag)}</span>` : ''}</div><span class="row why">${I(ic, 15)}<span>${esc(sub)}</span></span></div>`).join('')}</section>` : `<div class="cd ok">${I('check', 20)}<div><b>Nada pendiente hoy</b><span>Si algo necesita tu atención, saldrá aquí</span></div></div>`,
      proximo: () => `<div class="sec">Lo próximo<a href="#/agenda">Agenda</a></div>
        ${next.length ? `<div class="cd list">${next.map(e => { const d = new Date(e.start), n = C.daysBetween(now, d); return `<div class="li tap" data-act="evDetail" data-id="${esc(e.id)}"><span class="day"><small>${n === 0 ? 'Hoy' : C.DIA3[d.getDay()]}</small><b>${d.getDate()}</b></span><i class="vbar" style="background:${V.evColor(e)}"></i><div class="t"><b>${esc(e.title)}</b><span>${esc([V.evTime(e), e.place].filter(Boolean).join(' · '))}</span></div></div>`; }).join('')}</div>`
          : `<div class="cd flat">Nada en la agenda. <button data-act="newEvent">Añadir algo</button></div>`}`,
      apuntes: () => nb ? `<a class="cd tap row one" href="#/leer/${esc(nb[0].id)}/${esc(nb[1].next.id)}"><span class="bdg">${I('play', 15)}</span><div class="grow"><b>Sigue con ${esc(nb[0].title)}</b><span>${esc([nb[1].next.n, nb[1].next.title].filter(Boolean).join(' '))}</span></div><span class="mu sm">${nb[1].pct} %</span></a>` : '',
      dinero: () => hasMoney && m.history.length > 2 ? `<section class="cd gr">${V.moneyCard()}</section>${deb}` : deb,
      archivos: () => files.length ? `<div class="sec">Nuevo en Canvas<button data-act="uniFiles">Archivos</button></div><div class="cd list">${files.map(x => V.fileRow(x, V.subj(x.subject).name)).join('')}</div>` : '',
    };
    return `<div class="view chatty">
      ${V.head(C.longDate(now), V.greeting(), `<button class="circ" data-act="speakBrief" aria-label="Escuchar el resumen">${I('head', 18)}</button><a class="circ" href="#/ajustes" aria-label="Ajustes">${I('gear', 19)}</a>`)}
      ${s.demo ? `<a href="#/ajustes" class="pill p-v" style="margin-top:12px">Datos de ejemplo. Toca para salir</a>` : ''}
      ${V.working()}
      ${(ui.home || Object.keys(B)).filter(k => B[k] && !hide.includes(k)).map(k => B[k]()).join('\n')}
      ${V.chatThread('home')}
      ${V.chatBar('home', ['¿Qué hago primero hoy?', 'Apunta 12 € en comida', 'Pon Dinero lo primero', 'Hazme apuntes de un tema'])}
    </div>`;
  };
})(window);
