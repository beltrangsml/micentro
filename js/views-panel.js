/* MiCentro · Inicio: lo que necesita tu atención, lo próximo y cómo vas.
   Lo que está vacío no se enseña. */
(function (G) {
  'use strict';
  const { I, esc } = UI, C = Core, V = G.Views, A = G.Act;
  const S = () => Store.s;
  let more = false;
  A.briefMore = () => { more = !more; App.render(); };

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

    const files = V.usable().filter(x => x.isNew).slice(0, 3);
    return `<div class="view">
      ${V.head(C.longDate(now), V.greeting(), `<button class="circ" data-act="speakBrief" aria-label="Escuchar el resumen">${I('head', 18)}</button><a class="circ" href="#/ajustes" aria-label="Ajustes">${I('gear', 19)}</a>`)}
      ${s.demo ? `<a href="#/ajustes" class="pill p-v" style="margin-top:10px">Datos de ejemplo · toca para salir</a>` : ''}
      <div class="brief${more || !long ? ' all' : ''}"><p>${text}</p>${long ? `<button data-act="briefMore">${more ? 'Ver menos' : 'Seguir leyendo'}</button>` : ''}</div>
      ${V.working()}

      ${todo.length ? `<div class="sec">Para hoy</div><div class="cd list">${todo.map(([at, ic, c, t, sub, tag, urg]) => `<div class="li tap" ${at}><span class="ico s" style="--c:${c}">${I(ic, 17)}</span><div class="t"><b>${esc(t)}</b><span>${esc(sub)}</span></div>${tag ? `<span class="pill ${urg === 'r' || urg === 'late' ? 'p-r' : urg === 'a' ? 'p-a' : ''}">${esc(tag)}</span>` : `<span class="ch">${I('chev', 15)}</span>`}</div>`).join('')}</div>` : ''}

      <div class="sec">Lo próximo<a href="#/agenda">Agenda</a></div>
      ${next.length ? `<div class="cd list">${next.map(e => { const d = new Date(e.start), n = C.daysBetween(now, d); return `<div class="li tap" data-act="evDetail" data-id="${esc(e.id)}"><span class="day"><small>${n === 0 ? 'Hoy' : C.DIA3[d.getDay()]}</small><b>${d.getDate()}</b></span><i class="vbar" style="background:${V.evColor(e)}"></i><div class="t"><b>${esc(e.title)}</b><span>${esc([V.evTime(e), e.place].filter(Boolean).join(' · '))}</span></div></div>`; }).join('')}</div>`
        : `<div class="cd flat">Nada en la agenda. <button data-act="newEvent">Añadir algo</button></div>`}

      ${hasMoney ? `<div class="sec">Dinero<a href="#/dinero">Ver todo</a></div>
      <a class="cd tap mny" href="#/dinero"><div class="row"><div class="grow"><span class="mu sm">Disponible</span><div class="big" data-count="${m.balance}" data-fmt="big">${e0}<small>,${c0}</small></div></div><div class="r"><span class="mu sm">A fin de mes</span><b>${C.money(f.end, { cents: false })}</b></div></div>
        ${lim ? `<div class="bar"><i style="width:${Math.min(100, used * 100)}%;background:${used > .85 ? 'var(--cal)' : 'var(--fin)'}"></i></div><div class="row sm mu" style="justify-content:space-between"><span>Gastado ${C.money(spent, { cents: false })}</span><span>Límite ${C.money(lim, { cents: false })}</span></div>` : ''}</a>` : ''}
      ${owed ? `<a class="cd tap row one" href="#/deben"><span class="ico s" style="--c:var(--fin)">${I('user', 17)}</span><div class="grow"><b>Te deben ${C.money(owed, { cents: owed % 1 !== 0 })}</b><span>${esc(debtors.map(x => x.student).join(', '))}</span></div><span class="ch">${I('chev', 15)}</span></a>` : ''}

      ${files.length ? `<div class="sec">Nuevo en Canvas<button data-act="uniFiles">Archivos</button></div><div class="cd list">${files.map(x => V.fileRow(x, V.subj(x.subject).name)).join('')}</div>` : ''}
    </div>`;
  };
})(window);
