/* MiCentro · Panel: todo lo que tienes de un vistazo, en tarjetas tipo widget.
   Cada tarjeta lleva a su sección. */
(function (G) {
  'use strict';
  const { I, esc } = UI, C = Core, V = G.Views;
  const S = () => Store.s;

  const card = (go, color, icon, title, right, body, extra = '') =>
    `<a class="cd tap pw" href="${go}" style="--c:${color}${extra}"><div class="pw-h"><span style="color:${color}">${I(icon, 14, 2.1)}</span>${title}<span class="r">${right || ''}</span></div>${body}</a>`;
  const ring = (pct, color, size = 64, w = 7) => { const r = (size - w) / 2, c = 2 * Math.PI * r;
    return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" class="svg"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-opacity=".18" stroke-width="${w}"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${Math.max(.001, Math.min(1, pct)) * c} ${c}" transform="rotate(-90 ${size / 2} ${size / 2})" style="filter:drop-shadow(0 0 5px ${color}66)"/></svg>`; };
  const bar = (pct, color) => `<div class="bar" style="height:6px;margin-top:9px"><i style="width:${Math.min(100, Math.max(2, pct))}%;background:${color}"></i></div>`;
  const evRow = (e, first) => `<div class="pw-ev"><i style="background:${V.evColor(e)}"></i><div><b>${esc(e.title)}</b><span style="${first ? `color:${V.evColor(e)};font-weight:600` : ''}">${esc(C.daysBetween(new Date(), e.start) === 0 ? C.hhmm(e.start) : C.relDay(e.start) + ' · ' + C.hhmm(e.start))}</span></div></div>`;

  V.panel = () => {
    const s = S(), m = s.money, now = new Date();
    const future = s.events.filter(e => new Date(e.start) >= now).sort((a, b) => new Date(a.start) - new Date(b.start));
    const today = future.filter(e => C.daysBetween(now, e.start) === 0);
    const tasks = s.tasks.filter(t => t.status !== 'sent').sort((a, b) => new Date(a.due) - new Date(b.due));
    const exam = future.find(e => e.type === 'exam');
    const owed = m.owed.reduce((a, x) => a + C.owedTotal(x), 0), debtors = m.owed.filter(x => C.owedTotal(x) > 0);
    const lim = m.budgets.reduce((a, b) => a + b.limit, 0), spent = m.budgets.reduce((a, b) => a + b.spent, 0), used = lim ? spent / lim : 0;
    const f = C.monthForecast(m), bankOk = s.demo || !!m.updated;
    const tp = s.study.topics, study = tp.length ? (tp.filter(t => t === 'ok').length + tp.filter(t => t === 'weak').length * .4) / tp.length : 0;
    const subs = [...m.subs].sort((a, b) => C.nextCharge(a.day) - C.nextCharge(b.day));
    const fut = m.future.filter(x => !x.done).sort((a, b) => new Date(a.date) - new Date(b.date));
    const urgent = s.mail.urgent, rules = Learn.rules(s).filter(r => r.on).length;
    const agentsOn = ['mail', 'uni', 'money', 'cal'].filter(k => s.agents[k].on).length;
    const alerts = [urgent.length && `${urgent.length} correo${urgent.length > 1 ? 's' : ''}`, tasks[0] && C.daysBetween(now, tasks[0].due) <= 1 && 'una entrega', used > .85 && 'presupuesto'].filter(Boolean);
    const [e0, c0] = C.money(m.balance).split(',');

    return `<div class="view">
      <div class="top"><div><div class="kick">${esc(C.longDate(now))}</div><div class="lt">Panel</div></div><div class="row" style="gap:8px"><button class="circ" data-act="speakBrief" aria-label="Escuchar el resumen">${I('head', 18)}</button><a class="circ" href="#/ajustes" aria-label="Ajustes">${I('gear', 19)}</a></div></div>
      <div class="row sm" style="gap:7px;margin:10px 4px 0;color:${alerts.length ? '#ffc266' : '#5fe07f'}"><span class="dot" style="background:${alerts.length ? '#ffb340' : '#30d158'};box-shadow:0 0 8px currentColor"></span>${alerts.length ? 'Pendiente: ' + alerts.join(', ') : 'Todo al día'}${s.demo ? '<span class="pill p-v" style="margin-left:auto">Demostración</span>' : ''}</div>
      ${(s.pending || []).length ? `<a class="cd row tap" href="#/nube" style="margin-top:10px;padding:10px 14px;gap:10px;border-color:rgba(139,123,255,.35)"><span class="pulse" style="--c:#8b7bff"></span><div class="grow sm"><b style="font-weight:600">Trabajando en la nube</b><div class="mu xs">${esc(s.pending.map(p => p.agent).join(', '))} · te aviso al terminar</div></div>${I('chev', 15)}</a>` : ''}

      ${card('#/agenda', '#8b7bff', 'spark', 'AHORA', today.length ? `${today.length} hoy` : '', `<div class="pw-split">
        <div style="flex:1.15;min-width:0">${future[0] ? `<div class="pw-big" style="color:${V.evColor(future[0])}">${C.daysBetween(now, future[0].start) === 0 ? C.hhmm(future[0].start) : esc(C.relDay(future[0].start))}</div><b class="pw-t2">${esc(future[0].title)}</b><div class="mu xs" style="margin-top:3px">${future[1] ? 'Luego: ' + esc(future[1].title) : 'Nada más por ahora'}</div>` : '<div class="pw-big">Libre</div><div class="mu xs">Sin eventos próximos</div>'}</div>
        <div class="pw-stats">
          <div><span style="color:#ff6b57">${I('mail', 14)}</span><div><b>${urgent.length ? urgent.length + ' por responder' : 'Bandeja al día'}</b><span>${urgent.length ? esc(urgent.map(x => x.from.split(' ')[0]).join(', ')) : 'nada urgente'}</span></div></div>
          ${tasks[0] ? `<div><span style="color:#8b7bff">${I('doc', 14)}</span><div><b>${esc(C.dueLabel(tasks[0].due))}</b><span>${esc(tasks[0].title)}</span></div></div>` : ''}
          ${owed ? `<div><span style="color:#30d158">${I('user', 14)}</span><div><b>${C.money(owed, { cents: owed % 1 !== 0 })}</b><span>te deben</span></div></div>` : ''}
        </div></div>`, ';background:linear-gradient(135deg,#241d45,#121019 70%)')}

      <div class="grid2" style="margin-top:12px">
        ${card('#/dinero', '#30d158', 'wallet', 'DINERO', '', bankOk ? `<div class="mu xs" style="margin-top:6px">Disponible</div><div class="pw-num">${e0}<small>,${c0}</small></div>${bar(used * 100, used > .85 ? '#ffb340' : '#30d158')}<div class="mu xs" style="margin-top:5px">${Math.round(used * 100)} % del presupuesto</div><div class="xs" style="margin-top:6px;color:#7ff0a0">Fin de mes: ${C.money(f.end, { cents: false })}</div>`
          : `<div class="pw-num" style="font-size:19px;margin-top:8px">Pon tu saldo</div><div class="mu xs">Toca y escribe lo que tienes en la cuenta</div>`, ';background:linear-gradient(150deg,#10291b,#121615 75%)')}
        ${card('#/agenda', '#ffb340', 'cal', 'AGENDA', `${future.length}`, future.length ? `<div style="margin-top:4px">${future.slice(0, 3).map((e, i) => evRow(e, !i)).join('')}</div>` : '<div class="pw-num" style="font-size:19px;margin-top:8px">Libre</div>', ';background:linear-gradient(150deg,#2e2210,#15130f 75%)')}
        ${card('#/correo', '#ff6b57', 'mail', 'CORREO', s.agents.mail.on ? '● activo' : '', `<div class="pw-num" style="margin-top:6px">${urgent.length}<small style="font-size:13px;color:var(--g)"> urgentes</small></div><div class="mu xs" style="margin-top:2px">${s.mail.unread} sin leer${s.mail.ignorable ? ' · ' + s.mail.ignorable + ' sin importancia' : ''}</div>${urgent[0] ? `<div class="xs" style="margin-top:8px;color:#ffab9e">${I('spark', 11)} ${urgent.length === 1 ? 'Respuesta lista' : urgent.length + ' respuestas listas'}</div>` : ''}`, ';background:linear-gradient(150deg,#2a1714,#151314 75%)')}
        ${card('#/estudio', '#5ac8fa', 'cards', 'ESTUDIO', '', `<div class="row" style="gap:10px;margin-top:6px"><div style="position:relative;width:62px;height:62px;flex:none">${ring(study, '#5ac8fa', 62, 7)}<b style="position:absolute;inset:0;display:grid;place-items:center;font:800 15px var(--fd)">${Math.round(study * 100)}%</b></div><div style="min-width:0">${exam ? `<b style="font:800 20px var(--fd)">${C.daysBetween(now, exam.start)}<small style="font-size:11px;color:var(--g)"> días</small></b><div class="mu xs" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(exam.title.replace(/^Examen (de )?/, ''))}</div>` : '<div class="mu xs">Sin exámenes</div>'}</div></div><div class="mu xs" style="margin-top:8px">${s.study.today.length ? s.study.today.length + ' sesiones hoy' : 'Plan al día'}</div>`, ';background:linear-gradient(150deg,#112536,#111418 75%)')}
      </div>

      ${card('#/uni', '#7b6bff', 'cap', 'ENTREGAS', tasks.length ? `${tasks.length} pendiente${tasks.length > 1 ? 's' : ''}` : '', tasks.length ? `<div style="margin-top:4px">${tasks.slice(0, 3).map((t, i) => { const sj = V.subj(t.subject); return `<div class="pw-ev"><i style="background:${sj.color}"></i><div style="flex:1;min-width:0"><b>${esc(t.title)}</b><span style="${!i ? 'color:#b2a8ff;font-weight:600' : ''}">${esc(sj.name)} · ${esc(C.dueLabel(t.due))}</span></div>${t.status === 'review' ? '<span class="pill p-g" style="flex:none">Hecha</span>' : `<span class="pill ${C.urgency(t.due) === 'r' ? 'p-r' : C.urgency(t.due) === 'a' ? 'p-a' : ''}" style="flex:none">${esc(C.relDay(t.due))}</span>`}</div>`; }).join('')}</div>` : '<div class="mu sm" style="margin-top:8px">Todo entregado. Canvas al día.</div>', ';margin-top:12px')}

      <div class="grid2" style="margin-top:12px">
        ${card('#/deben', '#30d158', 'user', 'TE DEBEN', '', `<div class="pw-num" style="margin-top:6px;color:#7ff0a0">${C.money(owed, { cents: owed % 1 !== 0 })}</div><div class="mu xs" style="margin-top:2px">${debtors.length ? debtors.map(x => esc(x.student)).join(', ') : 'Nadie, todo cobrado'}</div>`)}
        ${card('#/limites', '#64d2ff', 'repeat', 'PRÓXIMOS COBROS', '', `<div style="margin-top:6px;display:grid;gap:6px">${subs.slice(0, 2).map(x => `<div class="row xs" style="gap:6px"><b style="font:600 12.5px var(--f);flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(x.name)}</b><span class="mu">${C.money(x.amount)}</span></div><div class="mu" style="font-size:11px;margin-top:-5px">${esc(C.relDay(C.nextCharge(x.day)))}</div>`).join('') || '<span class="mu xs">Sin suscripciones</span>'}</div>`)}
      </div>

      ${card('#/limites', '#ff9f0a', 'bag', `GASTOS DE ${C.MESES[now.getMonth()].toUpperCase()}`, `${C.money(spent, { cents: false })} / ${C.money(lim, { cents: false })}`, `<div style="display:grid;gap:9px;margin-top:8px">${m.budgets.map(b => `<div style="display:grid;grid-template-columns:88px 1fr 60px;gap:10px;align-items:center;font-size:12.5px"><span>${esc(b.name)}</span><div class="bar" style="height:6px"><i style="width:${Math.min(100, b.spent / b.limit * 100)}%;background:${b.spent > b.limit * .85 ? '#ffb340' : b.color}"></i></div><b style="text-align:right;font-weight:600">${C.money(b.spent, { cents: false })}</b></div>`).join('')}</div>${fut[0] ? `<div class="mu xs" style="margin-top:10px">${I('calplus', 11)} Próximo gasto previsto: ${esc(fut[0].name)} · ${C.money(fut[0].amount, { cents: false })} · ${esc(C.relDay(fut[0].date).toLowerCase())}</div>` : ''}`, ';margin-top:12px')}

      ${card('#/memoria', '#b2a8ff', 'spark', 'AGENTES', `${agentsOn} de 4 activos`, `<div class="pw-agents">${[['mail', 'Correo', 'var(--mail)', 'mail'], ['uni', 'Uni', 'var(--uni)', 'cap'], ['money', 'Dinero', 'var(--fin)', 'wallet'], ['cal', 'Agenda', 'var(--cal)', 'cal']].map(([k, n, c, ic]) => `<div style="--c:${c}" class="${s.agents[k].on ? 'on' : ''}"><span class="ico s">${I(ic, 15)}</span><b>${n}</b><small>${s.agents[k].on ? 'Activo' : 'Apagado'}</small></div>`).join('')}</div><div class="mu xs" style="margin-top:10px">${I('spark', 11)} Han aprendido ${rules} cosa${rules === 1 ? '' : 's'} de cómo trabajas</div>`, ';margin-top:12px')}
    </div>`;
  };
})(window);
