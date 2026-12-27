/* MiCentro · Inicio: lo que necesita tu atención, lo próximo y cómo vas.
   Lo que está vacío no se enseña. */
(function (G) {
  'use strict';
  const { I, esc } = UI, C = Core, V = G.Views, A = G.Act;
  const S = () => Store.s;
  let more = false;
  A.briefMore = () => { more = !more; App.render(); };
  const ring = p => { const R = 26, L = 2 * Math.PI * R; return `<svg class="wr" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="${R}"/><circle class="a${p > 85 ? ' hot' : p ? '' : ' no'}" cx="32" cy="32" r="${R}" stroke-dasharray="${(L * Math.min(1, p / 100)).toFixed(1)} ${L.toFixed(1)}"/><text x="32" y="37">${p}%</text></svg>`; };
  const w = (href, label, num, foot, cls = '') => `<a class="cd tap kp ${cls}" href="${href}"><span class="lab">${label}</span>${num}<small>${foot}</small></a>`;
  const wn = (n, u = '') => `<b class="wn" data-roll>${n}${u ? `<i>${u}</i>` : ''}</b>`;

  V.panel = () => {
    const s = S(), m = s.money, now = new Date(), next = V.upcoming().slice(0, 4);
    const owed = m.owed.reduce((a, x) => a + C.owedTotal(x), 0), debtors = m.owed.filter(x => C.owedTotal(x) > 0);
    const lim = m.budgets.reduce((a, b) => a + b.limit, 0), spent = m.budgets.reduce((a, b) => a + b.spent, 0), used = lim ? spent / lim : 0;
    const f = C.monthForecast(m), hasMoney = s.demo || !!m.updated;
    const tasks = s.tasks.filter(t => t.status !== 'sent').sort((a, b) => new Date(a.due) - new Date(b.due));
    const text = s.brief && C.daysBetween(s.brief.at, now) === 0 ? esc(s.brief.text.replace(/^\s*(buenos días|buenas tardes|buenas noches|hola)[^.!:]{0,30}[.!:]\s*/i, '')) : V.briefing();
    const long = text.replace(/<[^>]+>/g, '').length > 190;
    const [e0, c0] = C.money(m.balance).split(',');
    const hero = hasMoney ? `<a class="ch1" href="#/dinero"><span data-when>Saldo disponible</span><b class="big" data-count="${m.balance}" data-fmt="big">${e0}<small>,${c0}</small></b>${Math.abs(m.balance - m.history[0]) >= .01 && m.history.length > 1 ? `<small class="${m.balance < m.history[0] ? 'dw' : ''}">${m.balance < m.history[0] ? '−' : '+'}${C.money(Math.abs(m.balance - m.history[0]))} en ${m.history.length} días</small>` : ''}</a>${m.history.length > 2 ? V.chart(m.history, [m.balance], 74) : ''}` : `<button class="ch1" data-act="editBalance"><span>Saldo disponible</span><b class="big">Sin poner</b><small>Toca para ponerlo</small></button>`;

    /* solo lo que pide hacer algo */
    const todo = [];
    if (!s.demo && !s.cloud.token) todo.push([`data-go="#/nube"`, 'cloud', 'var(--uni)', 'Conecta tu nube', 'Pega tu token para leer correo, Canvas y calendario']);
    if (G.Avisos && Avisos.offer()) todo.push([`data-go="#/avisos"`, 'bell', 'var(--uni)', 'Activa los avisos', 'Entregas, notas y respuestas sin abrir la app']);
    tasks.filter(t => t.status === 'review').forEach(t => todo.push([`data-go="#/tarea/${esc(t.id)}"`, 'check', 'var(--fin)', 'Trabajo listo para revisar', t.title, `${String(t.result.grade).replace('.', ',')}`]));
    tasks.filter(t => t.status !== 'review' && C.daysBetween(now, t.due) <= 7).slice(0, 3).forEach(t => todo.push([`data-act="taskSheet" data-id="${esc(t.id)}"`, 'cap', V.subj(t.subject).color, t.title, V.subj(t.subject).name, C.relDay(t.due), C.urgency(t.due)]));
    (s.gradeNews || []).slice(0, 3).forEach(n => todo.push([`data-go="#/notas/${esc(n.course)}"`, 'chart', V.subj(n.course).color, 'Nota nueva: ' + G.Grades.show(n.grade, 2), `${C.calm(n.name)} · ${V.subj(n.course).name}`]));
    s.mail.urgent.slice(0, 3).forEach(x => todo.push([`data-act="openDraft" data-id="${esc(x.id)}"`, 'mail', 'var(--mail)', x.from, x.subject, 'Responder']));
    if (s.detected.length) todo.push([`data-go="#/agenda"`, 'cal', 'var(--cal)', s.detected.length === 1 ? s.detected[0].title : `${s.detected.length} fechas detectadas`, '¿Lo añado a tu agenda?']);
    m.subs.filter(x => C.daysBetween(now, C.nextCharge(x.day)) <= 1).forEach(x => todo.push([`data-go="#/limites"`, 'repeat', 'var(--fin)', `${x.name} se cobra ${C.relDay(C.nextCharge(x.day)).toLowerCase()}`, 'Suscripción', C.money(x.amount)]));
    if (!hasMoney) todo.push([`data-act="editBalance"`, 'wallet', 'var(--fin)', 'Pon tu saldo', 'Para calcular cómo llegas a fin de mes']);

    const files = V.usable().filter(x => x.isNew).slice(0, 3), ui = s.ui || {}, hide = ui.hide || ['resumen'];
    const wait = s.mail.urgent.length, exam = V.upcoming().find(e => e.type === 'exam'), dx = exam ? C.daysBetween(now, exam.start) : 0;
    const deb = owed ? `<a class="cd tap row one" href="#/deben"><span class="bdg">${I('user', 16)}</span><div class="grow"><b>Te deben ${C.money(owed, { cents: owed % 1 !== 0 })}</b><span>${esc(debtors.map(x => x.student).join(', '))}</span></div><span class="ch">${I('chev', 15)}</span></a>` : '';
    const nb = (s.notes || []).map(n => [n, G.Notes.progress(n, (s.noteData || {})[n.id])]).filter(x => x[1].next).sort((a, b) => b[1].done - a[1].done)[0];
    const B = {
      resumen: () => `<div class="brief${more || !long ? ' all' : ''}"><p>${text}</p>${long ? `<button data-act="briefMore">${more ? 'Ver menos' : 'Seguir leyendo'}</button>` : ''}</div>`,
      cifras: () => { const t = tasks[0], p = Math.round(used * 100), names = [...new Set(s.mail.urgent.map(x => String(x.from).split(' ')[0]))];
        return `<div class="wg">${w('#/uni', 'Entregas', wn(tasks.length), t ? `${esc(V.subj(t.subject).name)}, <i class="${/^(r|late)$/.test(C.urgency(t.due)) ? 'cr' : ''}">${esc(C.relDay(t.due).toLowerCase())}</i>` : 'Todo entregado')}
        ${w('#/correo', 'Correo', wn(wait), wait ? esc(names.length > 2 ? `${names[0]} y ${names.length - 1} más` : names.join(' y ')) : 'Nadie espera')}
        ${hasMoney && lim ? w('#/limites', 'Gastado', ring(p), `${C.money(spent, { cents: false })} de ${C.money(lim, { cents: false })}`) : w('#/dinero', 'Me deben', wn(C.money(owed, { cents: false })), debtors.length ? esc(debtors.map(x => x.student).join(', ')) : 'Nadie te debe')}
        ${exam ? w('#/estudio', 'Examen', dx === 0 ? wn('Hoy') : wn(dx, dx === 1 ? 'día' : 'días'), esc(exam.title.replace(/^(Examen|Final)( de)? /i, ''))) : w('#/agenda', 'Esta semana', wn(V.upcoming().filter(e => C.daysBetween(now, e.start) <= 7).length), 'en tu agenda')}</div>`; },
      hoy: () => todo.length ? `<div class="sec">Por hacer<span>${todo.length}</span></div><div class="cd list todo">${todo.map(([at, , , t, sub, tag, urg]) => `<div class="li tap" ${at}><div class="t"><b class="w2">${esc(t)}</b><span>${esc(sub)}</span></div>${tag ? `<span class="fch${urg === 'r' || urg === 'late' ? ' cr' : tag === 'Responder' ? ' go' : ''}">${esc(tag)}</span>` : `<span class="ch">${I('chev', 14)}</span>`}</div>`).join('')}</div>` : `<div class="cd ok">${I('check', 20)}<div><b>Nada pendiente hoy</b><span>Si algo necesita tu atención, saldrá aquí</span></div></div>`,
      proximo: () => `<div class="sec">Próximamente<a href="#/agenda">Agenda</a></div>
        ${next.length ? `<div class="cd list">${next.map(e => `<div class="li tap" data-act="evDetail" data-id="${esc(e.id)}"><span class="hh"><b>${esc(C.hhmm(e.start) === '00:00' ? 'Todo' : C.hhmm(e.start))}</b><small>${esc(C.relDay(e.start))}</small></span><div class="t"><b>${esc(e.title)}</b><span>${esc(e.place || V.typeName(e.type))}</span></div></div>`).join('')}</div>`
          : `<div class="cd flat">Nada en la agenda. <button data-act="newEvent">Añadir algo</button></div>`}`,
      apuntes: () => nb ? `<a class="cd tap row one" href="#/leer/${esc(nb[0].id)}/${esc(nb[1].next.id)}"><span class="bdg">${I('play', 15)}</span><div class="grow"><b>Sigue con ${esc(nb[0].title)}</b><span>${esc([nb[1].next.n, nb[1].next.title].filter(Boolean).join(' '))}</span></div><span class="mu sm">${nb[1].pct} %</span></a>` : '',
      dinero: () => deb,
      archivos: () => files.length ? `<div class="sec">Nuevo en Canvas<button data-act="uniFiles">Archivos</button></div><div class="cd list">${files.map(x => V.fileRow(x, V.subj(x.subject).name)).join('')}</div>` : '',
    };
    return `<div class="view chatty">
      ${V.head(C.longDate(now), V.greeting(), `<button class="circ" data-act="speakBrief" aria-label="Escuchar el resumen">${I('head', 18)}</button><a class="circ" href="#/ajustes" aria-label="Ajustes">${I('gear', 19)}</a>`, hero, 'casa')}
      ${s.demo ? `<a href="#/ajustes" class="pill p-v" style="margin-top:4px">Datos de ejemplo. Toca para salir</a>` : ''}
      ${V.working()}
      ${(ui.home || ['resumen', 'cifras', 'proximo', 'hoy', 'apuntes', 'dinero', 'archivos']).filter(k => B[k] && !hide.includes(k)).map(k => B[k]()).join('\n')}
      ${V.chatThread('home')}
      ${V.chatBar('home', ['¿Qué hago primero hoy?', 'Apunta 12 € en comida', 'Pon Dinero lo primero', 'Hazme apuntes de un tema'])}
    </div>`;
  };
})(window);
