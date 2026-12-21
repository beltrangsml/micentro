/* MiCentro · Dinero, Me deben (clases particulares), Gastos futuros, Límites y suscripciones */
(function (G) {
  'use strict';
  const { I, esc } = UI, C = Core, V = G.Views, A = G.Act;
  const S = () => Store.s, M = () => Store.s.money;
  const CATS = { comida: ['Comida', '#ff9f0a', 'bag'], ocio: ['Ocio', '#bf5af2', 'spark'], transporte: ['Transporte', '#64d2ff', 'train'], otros: ['Otros', '#8e8e93', 'tray'], ingreso: ['Ingreso', '#30d158', 'down'] };
  const cat = k => CATS[k] || CATS.otros;
  const totalOwed = () => M().owed.reduce((a, s) => a + C.owedTotal(s), 0);

  function chart(hist) {
    if (hist.length < 2) return '<div class="empty sm">Aún no hay historial</div>';
    const min = Math.min(...hist), max = Math.max(...hist), W = 330, H = 110, pad = 12;
    const pts = hist.map((v, i) => [i / (hist.length - 1) * W, pad + (1 - (v - min) / (max - min || 1)) * (H - pad * 2)]);
    // curva suave (Catmull-Rom a Bézier)
    let d = `M${pts[0][0]} ${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`; }
    const up = hist[hist.length - 1] >= hist[0], c = up ? '#30d158' : '#ff6b57', c2 = up ? '#7ff0c0' : '#ffb340', l = pts[pts.length - 1];
    return `<div data-scrub='${JSON.stringify(hist)}' style="position:relative;touch-action:pan-y"><div class="scrub-tip" style="opacity:0"></div>
      <svg viewBox="0 0 ${W} ${H + 8}" style="width:100%;display:block;overflow:visible" class="svg"><defs><linearGradient id="fg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity=".38"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient><linearGradient id="fs" x1="0" x2="1"><stop offset="0" stop-color="${c}" stop-opacity=".5"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
      ${[.25, .5, .75].map(y => `<line x1="0" x2="${W}" y1="${(H * y).toFixed(0)}" y2="${(H * y).toFixed(0)}" stroke="#fff" stroke-opacity=".05" stroke-dasharray="2 5"/>`).join('')}
      <path d="${d} L${W} ${H + 8} L0 ${H + 8}Z" fill="url(#fg)"/><path d="${d}" fill="none" stroke="url(#fs)" stroke-width="3" stroke-linecap="round" style="filter:drop-shadow(0 4px 10px ${c}66)"/>
      <line class="sx" x1="0" x2="0" y1="0" y2="${H + 8}" stroke="#fff" stroke-opacity="0" stroke-width="1"/><circle class="sd" cx="${l[0]}" cy="${l[1].toFixed(1)}" r="5.5" fill="${c2}" stroke="#101014" stroke-width="3"/></svg></div>`;
  }
  V.initScrub = () => document.querySelectorAll('[data-scrub]').forEach(box => {
    const h = JSON.parse(box.dataset.scrub), svg = box.querySelector('svg'), tip = box.querySelector('.scrub-tip'), dot = svg.querySelector('.sd'), ln = svg.querySelector('.sx');
    const min = Math.min(...h), max = Math.max(...h), W = 330, H = 110, pad = 12, last = [dot.getAttribute('cx'), dot.getAttribute('cy')];
    const move = e => { const r = svg.getBoundingClientRect(), x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), i = Math.round(x * (h.length - 1));
      const px = i / (h.length - 1) * W, py = pad + (1 - (h[i] - min) / (max - min || 1)) * (H - pad * 2);
      dot.setAttribute('cx', px); dot.setAttribute('cy', py); ln.setAttribute('x1', px); ln.setAttribute('x2', px); ln.setAttribute('stroke-opacity', '.3');
      const day = new Date(Date.now() - (h.length - 1 - i) * C.DAY); tip.innerHTML = `${C.money(h[i])}<small>${C.relDay(day)}</small>`; tip.style.opacity = 1; };
    const end = () => { dot.setAttribute('cx', last[0]); dot.setAttribute('cy', last[1]); ln.setAttribute('stroke-opacity', '0'); tip.style.opacity = 0; };
    box.addEventListener('pointerdown', move); box.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch') move(e); });
    box.addEventListener('pointerup', end); box.addEventListener('pointerleave', end); box.addEventListener('pointercancel', end);
  });

  /* ---------------- DINERO ---------------- */
  V.dinero = () => {
    const m = M(), s = S(), f = C.monthForecast(m), owed = totalOwed();
    const fut = m.future.filter(x => !x.done).sort((a, b) => new Date(a.date) - new Date(b.date));
    const subsTotal = m.subs.reduce((a, x) => a + x.amount, 0);
    const nextSub = [...m.subs].sort((a, b) => C.nextCharge(a.day) - C.nextCharge(b.day))[0];
    const budget = m.budgets.reduce((a, b) => a + b.limit, 0), spent = m.budgets.reduce((a, b) => a + b.spent, 0);
    const bankOk = true;  /* Dinero es manual: el saldo lo pones tú */
    const [e, c] = C.money(m.balance).split(',');
    return `<div class="view">
      <div class="top"><div><div class="kick">${I('lock', 12)}Solo en tu iPhone${m.updated ? ' · saldo puesto ' + esc(C.relDay(m.updated).toLowerCase()) + ' ' + C.hhmm(m.updated) : ''}</div><div class="lt">Dinero</div></div><button class="circ" data-act="editBalance" aria-label="Poner el saldo">${I('edit', 18)}</button></div>
      ${bankOk ? `<div style="margin-top:18px;padding:0 4px"><div class="mu row" style="font-size:14px;gap:6px">Disponible en tu cuenta</div>
        <div class="tap" data-act="editBalance" data-count="${m.balance}" data-fmt="big" style="font:800 46px var(--fd);letter-spacing:-1.8px;line-height:1.15;font-variant-numeric:tabular-nums">${e}<span style="font-size:28px;color:#aeaeb2">,${c}</span></div>
        ${m.history.length > 1 ? `<span class="pill ${m.balance >= m.history[0] ? 'p-g' : 'p-r'}" style="margin-top:4px">${I(m.balance >= m.history[0] ? 'up' : 'down', 11)}${C.money(Math.abs(m.balance - m.history[0]))} este mes</span>` : ''}</div>
      <button class="pill" style="margin-top:10px" data-act="editBalance">${I('edit', 12)}${m.updated ? 'Corregir saldo' : 'Pon tu saldo actual'}</button>
      ${m.history.length > 1 ? `<div class="cd" style="margin-top:16px;padding:14px 14px 12px">${chart(m.history)}<div class="row mu xs" style="justify-content:space-between;margin-top:8px"><span>Hace 30 días</span><span>Desliza el dedo para ver cada día</span><span>Hoy</span></div></div>` : ''}`
      : ''}

      <div class="cd" style="margin-top:12px;padding:16px;background:linear-gradient(150deg,#102a1c,#16161b 70%);border-color:rgba(48,209,88,.28)">
        <div class="kick" style="font-size:11.5px">Previsión a fin de mes</div>
        <div class="row" style="align-items:baseline;gap:10px;margin-top:4px"><b style="font:700 28px var(--fd);letter-spacing:-.8px">${C.money(f.end)}</b>${owed ? `<span class="sm" style="color:#5fe07f">${C.money(f.withOwed)} si te pagan</span>` : ''}</div>
        <div class="mu xs" style="margin-top:6px;line-height:1.5">Saldo − suscripciones (${C.money(f.subs)}) − gastos previstos (${C.money(f.fut)})${owed ? ` · pendiente de cobro ${C.money(owed)}` : ''}</div></div>

      <div class="grid2" style="margin-top:12px">
        <a class="cd tap" style="padding:14px" href="#/deben"><span class="ico s" style="--c:var(--fin)">${I('user', 17)}</span><div class="mu sm" style="margin-top:10px">Me deben</div><b style="font:700 21px var(--fd);color:#5fe07f">${C.money(owed)}</b><div class="mu xs">${M().owed.length} alumno${M().owed.length === 1 ? '' : 's'}</div></a>
        <a class="cd tap" style="padding:14px" href="#/futuros"><span class="ico s" style="--c:var(--cal)">${I('calplus', 17)}</span><div class="mu sm" style="margin-top:10px">Gastos futuros</div><b style="font:700 21px var(--fd);color:#ffc266">${C.money(fut.reduce((a, x) => a + x.amount, 0))}</b><div class="mu xs">${fut[0] ? 'Próximo: ' + esc(C.relDay(fut[0].date)) : 'Ninguno'}</div></a>
      </div>

      <a class="cd tap" style="margin-top:12px;padding:15px 16px;display:block" href="#/limites">
        <div class="row sm" style="justify-content:space-between"><b style="font-weight:600;font-size:14.5px">Límites de ${C.MESES[new Date().getMonth()]}</b><span class="mu">${C.money(spent, { cents: false })} / ${C.money(budget, { cents: false })}</span></div>
        <div class="row" style="gap:3px;height:9px;margin:11px 0 10px">${m.budgets.map(b => `<i style="width:${b.spent / Math.max(budget, spent) * 100}%;background:${b.color};border-radius:5px;height:9px"></i>`).join('')}<i style="flex:1;background:#2a2a31;border-radius:5px;height:9px"></i></div>
        <div class="row xs" style="gap:12px;color:#aeaeb2;flex-wrap:wrap">${m.budgets.map(b => `<span><b style="color:${b.color}">●</b> ${esc(b.name)}</span>`).join('')}</div></a>

      <a class="cd tap row" style="margin-top:12px;padding:12px 14px;gap:12px" href="#/limites"><span class="ico" style="--c:var(--cal)">${I('repeat', 18)}</span><div class="grow"><b style="font:600 14.5px var(--f)">${m.subs.length} suscripciones · ${C.money(subsTotal)}/mes</b><div class="mu" style="font-size:12.5px">${nextSub ? `${esc(nextSub.name)} se cobra ${C.relDay(C.nextCharge(nextSub.day)).toLowerCase()} · ${C.money(nextSub.amount)}` : 'Añade las tuyas'}</div></div>${I('chev', 16)}</a>

      ${m.movements.length ? `<div class="sec">Movimientos<span>apuntados por ti</span></div><div class="cd list">${m.movements.slice(0, movAll ? 500 : 8).map(x => `<div class="li tap" data-act="recat" data-id="${x.id}"><span class="ico s" style="--c:${cat(x.cat)[1]}">${I(cat(x.cat)[2], 16)}</span><div class="t"><b>${esc(x.name)}</b><span>${esc(cat(x.cat)[0])} · ${esc(C.relDay(x.date))}</span></div><b style="font-weight:600;color:${x.amount > 0 ? '#5fe07f' : 'inherit'}">${C.money(x.amount, { sign: true })}</b></div>`).join('')}${m.movements.length > 8 ? `<button class="li tap" style="justify-content:center;width:100%;color:var(--fin);font:500 14.5px var(--f)" data-act="movAll">${movAll ? 'Ver menos' : `Ver todos (${m.movements.length})`}</button>` : ''}</div><div class="mu xs" style="text-align:center;margin-top:8px">Toca un movimiento para cambiarlo o borrarlo</div>` : ''}
      <button class="btn full" style="margin-top:14px" data-act="addMove">${I('plus', 18)}Apuntar un gasto o ingreso</button>
    </div>`;
  };
  A.addMove = () => {
    const { el } = UI.sheet(`<div class="sh-h"><span class="ico" style="--c:var(--fin);width:46px;height:46px;border-radius:14px">${I('euro', 21)}</span><div><b>Apuntar movimiento</b><span class="mu sm">De tu cuenta o en efectivo · ajusta el saldo solo</span></div></div>
      <div class="seg" style="margin-bottom:14px"><button class="on" data-t="-1">Gasto</button><button data-t="1">Ingreso</button></div>
      <label class="field"><span>Concepto</span><input name="n" placeholder="Ej.: Cena con amigos"></label>
      <div class="two"><label class="field"><span>Importe</span><input name="a" inputmode="decimal" placeholder="0,00 €"></label>
      <label class="field"><span>Categoría</span><select name="c">${Object.entries(CATS).filter(([k]) => k !== 'ingreso').map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('')}</select></label></div>
      <div class="mu xs" data-k="hint" style="margin:-4px 4px 12px;color:#b2a8ff;min-height:15px"></div>
      <button class="btn full" style="background:var(--fin);color:#05210f" data-k="ok">${I('check', 18)}Guardar</button>`);
    let sign = -1;
    el.querySelector('[name=n]').oninput = e => { const c = Learn.catFor(S(), e.target.value), h = el.querySelector('[data-k=hint]'); if (c && CATS[c]) { el.querySelector('[name=c]').value = c; h.innerHTML = `${I('spark', 11)} Lo pongo en ${esc(CATS[c][0])}, como la otra vez`; } else h.textContent = ''; };
    el.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { sign = +b.dataset.t; el.querySelectorAll('[data-t]').forEach(x => x.classList.toggle('on', x === b)); });
    el.querySelector('[data-k=ok]').onclick = () => {
      const n = el.querySelector('[name=n]').value.trim(), a = C.parseMoney(el.querySelector('[name=a]').value), c = el.querySelector('[name=c]').value;
      if (!n || !(a > 0)) return UI.toast('Pon concepto e importe', 'x', 'var(--red)');
      let l = []; Store.update(s => { if (sign < 0) l = Learn.teachCat(s, n, c); const m = s.money; m.movements.unshift({ id: Store.id(), name: n, cat: sign > 0 ? 'ingreso' : c, amount: sign * a, date: new Date().toISOString() }); m.balance = Math.round((m.balance + sign * a) * 100) / 100;
        if (sign < 0) { const b = m.budgets.find(x => x.id === c); if (b) b.spent = Math.round((b.spent + a) * 100) / 100; m.spent += a; } else m.income += a; });
      UI.close(); UI.toast('Apuntado'); App.render();
    };
  };
  /* cambiar la categoría de un movimiento: corrige el presupuesto y lo aprende para el resto */
  /* saldo a mano: lo que tengas ahora mismo en la cuenta */
  A.editBalance = () => {
    const m = M();
    const { el } = UI.sheet(`<div class="sh-h"><span class="ico" style="--c:var(--fin);width:46px;height:46px;border-radius:14px">${I('wallet', 21)}</span><div><b>Tu saldo actual</b><span class="mu sm">Lo que ves ahora mismo en tu app del banco</span></div></div>
      <label class="field"><span>Saldo disponible</span><input name="b" inputmode="decimal" value="${m.updated || m.balance ? String(m.balance).replace('.', ',') : ''}" placeholder="0,00 €"></label>
      <div class="mu xs" style="margin:-4px 4px 14px;line-height:1.5">Desde aquí, cada gasto o ingreso que apuntes lo sube o lo baja solo. Corrígelo cuando quieras.</div>
      <button class="btn full" style="background:var(--fin);color:#05210f" data-k="ok">${I('check', 18)}Guardar saldo</button>`);
    const inp = el.querySelector('[name=b]'); setTimeout(() => { inp.focus(); inp.select(); }, 350);
    el.querySelector('[data-k=ok]').onclick = () => {
      const raw = inp.value.trim(), neg = /^-/.test(raw), v = C.parseMoney(raw.replace(/^-/, ''));
      if (!(v >= 0) || raw === '') return UI.toast('Escribe tu saldo, por ejemplo 1.250,40', 'x', 'var(--red)');
      const b = Math.round((neg ? -v : v) * 100) / 100;
      Store.update(s => { const mm = s.money; mm.balance = b; mm.updated = new Date().toISOString(); const h = mm.history || (mm.history = []); if (h.length) h[h.length - 1] = b; else h.push(b); });
      UI.close(); UI.toast('Saldo guardado'); App.render();
    };
  };
  let movAll = false;
  A.movAll = () => { movAll = !movAll; App.render(); };
  /* borrar un ingreso o gasto: deshace su efecto en el saldo, el presupuesto y los totales del mes */
  const delMove = async x => {
    UI.close(); await new Promise(r => setTimeout(r, 380));
    const ok = await UI.confirmSheet({ icon: 'x', color: 'var(--red)', title: `¿Borrar «${x.name}»?`, sub: `${C.money(x.amount, { sign: true })} · ${C.relDay(x.date)}. El saldo y el presupuesto se corrigen solos.`, ok: 'Borrar', danger: true });
    if (!ok) return;
    Store.update(s => { const m = s.money, k = m.movements.find(v => v.id === x.id); if (!k) return;
      m.movements = m.movements.filter(v => v.id !== x.id);
      m.balance = Math.round((m.balance - k.amount) * 100) / 100;
      const thisMonth = new Date(k.date).getMonth() === new Date().getMonth() && new Date(k.date).getFullYear() === new Date().getFullYear();
      if (k.amount < 0) { const b = m.budgets.find(v => v.id === k.cat); if (b && thisMonth) b.spent = Math.max(0, Math.round((b.spent + k.amount) * 100) / 100); if (thisMonth) m.spent = Math.max(0, Math.round((m.spent + k.amount) * 100) / 100); }
      else if (thisMonth) m.income = Math.max(0, Math.round((m.income - k.amount) * 100) / 100); });
    UI.toast('Movimiento borrado', 'check', 'var(--g)'); App.render();
  };
  A.recat = el => {
    const x = M().movements.find(k => k.id === el.dataset.id); if (!x) return;
    const head = `<div class="sh-h"><span class="ico" style="--c:${cat(x.cat)[1]};width:46px;height:46px;border-radius:14px">${I(cat(x.cat)[2], 21)}</span><div><b>${esc(x.name)}</b><span class="mu sm">${C.money(x.amount, { sign: true })} · ${esc(C.relDay(x.date))}</span></div></div>`;
    const delBtn = `<button class="btn full" style="margin-top:14px;color:#ff7a70" data-k="del">${I('x', 17)}Borrar ${x.amount > 0 ? 'ingreso' : 'gasto'}</button>`;
    if (x.amount > 0) { const { el: sh } = UI.sheet(head + delBtn); sh.querySelector('[data-k=del]').onclick = () => delMove(x); return; }
    const { el: sh } = UI.sheet(`${head}
      <div class="kick" style="margin:0 4px 8px">¿En qué categoría va?</div>
      <div class="cd list">${Object.entries(CATS).filter(([k]) => k !== 'ingreso').map(([k, v]) => `<div class="li tap" data-c="${k}"><span class="ico s" style="--c:${v[1]}">${I(v[2], 16)}</span><div class="t"><b>${v[0]}</b></div>${x.cat === k ? `<span style="color:var(--fin)">${I('check', 18)}</span>` : ''}</div>`).join('')}</div>
      <div class="mu xs" style="text-align:center;margin-top:12px">${I('spark', 11)} La próxima vez lo clasificará solo</div>${delBtn}`);
    sh.querySelector('[data-k=del]').onclick = () => delMove(x);
    sh.querySelectorAll('[data-c]').forEach(r => r.onclick = () => {
      const to = r.dataset.c; let l = [], moved = 0;
      Store.update(s => { const m = s.money; l = Learn.teachCat(s, x.name, to);
        m.movements.forEach(k => { if (k.amount < 0 && k.cat !== to && Learn.merchantKey(k.name) === Learn.merchantKey(x.name)) { const a = -k.amount, from = m.budgets.find(b => b.id === k.cat), dst = m.budgets.find(b => b.id === to);
          if (from) from.spent = Math.max(0, Math.round((from.spent - a) * 100) / 100); if (dst) dst.spent = Math.round((dst.spent + a) * 100) / 100; k.cat = to; moved++; } }); });
      UI.close(); UI.toast(moved > 1 ? `${moved} movimientos cambiados` : 'Categoría cambiada'); V.learned(l); App.render();
    });
  };

  /* ---------------- ME DEBEN (clases particulares) ---------------- */
  V.deben = () => {
    const m = M(), owed = totalOwed();
    const paidMonth = m.owed.reduce((a, s) => a + s.classes.filter(c => c.paid && new Date(c.date).getMonth() === new Date().getMonth()).reduce((x, c) => x + c.hours * s.rate, 0), 0);
    return `<div class="view sub">${V.nav('Dinero', '#/dinero', 'Me deben', `<button data-act="addStudent" style="color:var(--fin)">${I('plus', 22)}</button>`, 'var(--fin)')}
      <div style="padding:12px 4px 4px"><div class="mu" style="font-size:14px">Pendiente de cobrar</div><div style="font:700 44px var(--fd);letter-spacing:-1.6px;color:#5fe07f">${C.money(owed)}</div>
      <div class="mu sm">Cobrado este mes: ${C.money(paidMonth)}</div></div>
      ${m.owed.length ? m.owed.map(st => {
        const pend = st.classes.filter(c => !c.paid).sort((a, b) => new Date(a.date) - new Date(b.date)), debt = C.owedTotal(st);
        const hrs = pend.reduce((a, c) => a + c.hours, 0);
        return `<div class="cd" style="margin-top:14px;padding:16px">
          <div class="row" style="gap:12px"><span style="width:44px;height:44px;border-radius:50%;background:linear-gradient(135deg,#30d158,#0a9e5c);display:grid;place-items:center;font:700 16px var(--f);flex:none">${esc(st.student.charAt(0))}</span>
            <div class="grow"><b style="font:600 17px var(--fd)">${esc(st.student)}</b><div class="mu sm">${esc(st.subject)} · ${C.money(st.rate, { cents: st.rate % 1 !== 0 })}/h</div></div>
            <div style="text-align:right"><b style="font:700 19px var(--fd);color:${debt ? '#5fe07f' : 'var(--g)'}">${C.money(debt)}</b><div class="mu xs">${pend.length} clase${pend.length === 1 ? '' : 's'} · ${String(hrs).replace('.', ',')} h</div></div></div>
          ${pend.length ? `<div style="margin-top:12px;border-top:.5px solid var(--hl)">${pend.map(c => `<div class="li tap" style="min-height:44px;padding:9px 0" data-act="togglePaid" data-s="${st.id}" data-c="${c.id}"><span style="width:22px;height:22px;border-radius:50%;border:2px solid #48484f;flex:none"></span><div class="t"><b style="font:500 14.5px var(--f)">${esc(C.longDate(c.date))}</b></div><span class="mu sm">${String(c.hours).replace('.', ',')} h · ${C.money(c.hours * st.rate)}</span></div>`).join('')}</div>` : '<div class="mu sm" style="margin-top:12px">Todo cobrado ✓</div>'}
          <div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap">
            <button class="btn sm" data-act="addClass" data-s="${st.id}">${I('plus', 15)}Clase</button>
            ${debt ? `<button class="btn sm" style="background:var(--fin);color:#05210f" data-act="payAll" data-s="${st.id}">${I('check', 15)}Cobrado todo</button><button class="btn sm" data-act="shareDebt" data-s="${st.id}">${I('share', 15)}Enviar resumen</button>` : ''}
            <button class="btn sm danger" style="margin-left:auto" data-act="delStudent" data-s="${st.id}" aria-label="Borrar alumno">${I('trash', 15)}</button></div></div>`;
      }).join('') : `<div class="cd empty" style="margin-top:14px">${I('user', 28)}<b>Añade a tus alumnos</b>Apunta cada clase y verás al momento lo que te deben.</div>`}
      <button class="btn full" style="margin-top:14px" data-act="addStudent">${I('plus', 18)}Añadir alumno</button>
      <div class="mu xs" style="text-align:center;margin-top:10px">Toca una clase para marcarla como cobrada</div></div>`;
  };
  A.addStudent = () => {
    const { el } = UI.sheet(`<div class="sh-h"><span class="ico" style="--c:var(--fin);width:46px;height:46px;border-radius:14px">${I('user', 21)}</span><div><b>Nuevo alumno</b><span class="mu sm">Clases particulares</span></div></div>
      <label class="field"><span>Nombre</span><input name="n" placeholder="Ej.: Lucía"></label>
      <label class="field"><span>Asignatura y curso</span><input name="sub" placeholder="Ej.: Matemáticas · 2º ESO"></label>
      <label class="field"><span>Precio por hora</span><input name="r" inputmode="decimal" placeholder="15 €"></label>
      <button class="btn full" style="background:var(--fin);color:#05210f" data-k="ok">${I('check', 18)}Guardar</button>`);
    el.querySelector('[data-k=ok]').onclick = () => {
      const n = el.querySelector('[name=n]').value.trim(), r = C.parseMoney(el.querySelector('[name=r]').value);
      if (!n || !(r > 0)) return UI.toast('Pon nombre y precio', 'x', 'var(--red)');
      Store.update(s => s.money.owed.push({ id: Store.id(), student: n, subject: el.querySelector('[name=sub]').value.trim() || 'Clases', rate: r, classes: [] }));
      UI.close(); UI.toast(`${n} añadido`); App.render();
    };
  };
  A.addClass = el => {
    const st = M().owed.find(x => x.id === el.dataset.s);
    const today = new Date(), iso = `${today.getFullYear()}-${C.pad(today.getMonth() + 1)}-${C.pad(today.getDate())}`;
    const { el: sh } = UI.sheet(`<div class="sh-h"><span class="ico" style="--c:var(--fin);width:46px;height:46px;border-radius:14px">${I('plus', 21)}</span><div><b>Clase con ${esc(st.student)}</b><span class="mu sm">${C.money(st.rate)}/h</span></div></div>
      <div class="two"><label class="field"><span>Día</span><input type="date" name="d" value="${iso}"></label><label class="field"><span>Horas</span><select name="h">${[.5, 1, 1.5, 2, 2.5, 3].map(h => `<option value="${h}" ${h === 1 ? 'selected' : ''}>${String(h).replace('.', ',')} h</option>`).join('')}</select></label></div>
      <label class="row" style="margin:4px 4px 16px;gap:10px;font-size:15px"><input type="checkbox" name="p" style="width:20px;height:20px;accent-color:#30d158">Ya me la ha pagado</label>
      <button class="btn full" style="background:var(--fin);color:#05210f" data-k="ok">${I('check', 18)}Guardar clase</button>`);
    sh.querySelector('[data-k=ok]').onclick = () => {
      const d = sh.querySelector('[name=d]').value, h = +sh.querySelector('[name=h]').value, p = sh.querySelector('[name=p]').checked;
      const date = d ? new Date(d + 'T18:00:00') : new Date();
      Store.update(s => { const x = s.money.owed.find(k => k.id === st.id); x.classes.push({ id: Store.id(), date: date.toISOString(), hours: h, paid: p }); if (p) s.money.balance += h * x.rate; });
      UI.close(); UI.toast(p ? 'Clase apuntada y cobrada' : `Clase apuntada · +${C.money(h * st.rate)} pendiente`); App.render();
    };
  };
  A.togglePaid = el => {
    Store.update(s => { const st = s.money.owed.find(x => x.id === el.dataset.s), c = st.classes.find(x => x.id === el.dataset.c); c.paid = true; s.money.balance = Math.round((s.money.balance + c.hours * st.rate) * 100) / 100;
      s.money.movements.unshift({ id: Store.id(), name: `Clase · ${st.student}`, cat: 'ingreso', amount: c.hours * st.rate, date: new Date().toISOString() }); });
    UI.toast('Marcada como cobrada'); App.render();
  };
  A.payAll = async el => {
    const st = M().owed.find(x => x.id === el.dataset.s), debt = C.owedTotal(st);
    if (!(await UI.confirmSheet({ icon: 'check', color: 'var(--fin)', title: `¿${st.student} te ha pagado todo?`, sub: `${C.money(debt)} · se marcan todas las clases`, ok: 'Sí, cobrado' }))) return;
    Store.update(s => { const x = s.money.owed.find(k => k.id === st.id); x.classes.forEach(c => (c.paid = true)); s.money.balance = Math.round((s.money.balance + debt) * 100) / 100;
      s.money.movements.unshift({ id: Store.id(), name: `Clases · ${st.student}`, cat: 'ingreso', amount: debt, date: new Date().toISOString() }); });
    UI.toast(`+${C.money(debt)} cobrados`); App.render();
  };
  A.shareDebt = async el => {
    const st = M().owed.find(x => x.id === el.dataset.s), pend = st.classes.filter(c => !c.paid);
    const text = `Hola, te paso el resumen de las clases pendientes de ${st.student}:\n` + pend.map(c => `· ${C.dayMonth(c.date)}: ${String(c.hours).replace('.', ',')} h`).join('\n') + `\nTotal: ${C.money(C.owedTotal(st))} (${C.money(st.rate)}/h). ¡Gracias!`;
    if (navigator.share) { try { await navigator.share({ text }); } catch (e) {} }
    else { try { await navigator.clipboard.writeText(text); UI.toast('Resumen copiado'); } catch (e) { UI.sheet(`<div class="quote" style="--c:var(--fin)">${esc(text)}</div>`); } }
  };
  A.delStudent = async el => {
    const st = M().owed.find(x => x.id === el.dataset.s);
    if (!(await UI.confirmSheet({ icon: 'trash', color: 'var(--red)', title: `¿Borrar a ${st.student}?`, sub: 'Se borran también sus clases apuntadas', ok: 'Borrar', danger: true }))) return;
    Store.update(s => (s.money.owed = s.money.owed.filter(x => x.id !== st.id))); App.render();
  };

  /* ---------------- GASTOS FUTUROS ---------------- */
  V.futuros = () => {
    const list = M().future.slice().sort((a, b) => new Date(a.date) - new Date(b.date));
    const pend = list.filter(x => !x.done), done = list.filter(x => x.done);
    const groups = {};
    pend.forEach(x => { const d = new Date(x.date), k = C.MESES[d.getMonth()] + (d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : ''); (groups[k] = groups[k] || []).push(x); });
    const row = x => `<div class="li"><button data-act="futDone" data-id="${x.id}" style="width:24px;height:24px;border-radius:50%;border:2px solid ${x.done ? 'var(--fin)' : '#48484f'};background:${x.done ? 'var(--fin)' : 'none'};display:grid;place-items:center;color:#fff;flex:none" aria-label="Marcar pagado">${x.done ? I('check', 13, 3) : ''}</button>
      <div class="t tap" data-act="editFut" data-id="${x.id}"><b style="${x.done ? 'text-decoration:line-through;color:var(--g)' : ''}">${esc(x.name)}</b><span>${esc(C.relDay(x.date))} · ${esc(cat(x.cat)[0])}</span></div><b style="font-weight:600">${C.money(x.amount)}</b></div>`;
    return `<div class="view sub">${V.nav('Dinero', '#/dinero', 'Gastos futuros', `<button data-act="editFut" style="color:var(--cal)">${I('plus', 22)}</button>`, 'var(--cal)')}
      <div style="padding:12px 4px 4px"><div class="mu" style="font-size:14px">Tienes previsto gastar</div><div style="font:700 44px var(--fd);letter-spacing:-1.6px;color:#ffc266">${C.money(pend.reduce((a, x) => a + x.amount, 0))}</div><div class="mu sm">Se descuenta solo de tu previsión de cada mes</div></div>
      ${Object.keys(groups).length ? Object.entries(groups).map(([k, xs]) => `<div class="sec" style="text-transform:capitalize">${esc(k)}<span>${C.money(xs.reduce((a, x) => a + x.amount, 0))}</span></div><div class="cd list">${xs.map(row).join('')}</div>`).join('')
        : `<div class="cd empty" style="margin-top:14px">${I('calplus', 28)}<b>Nada previsto</b>Apunta viajes, regalos, matrículas… y la app te dirá cuánto te queda de verdad.</div>`}
      ${done.length ? `<div class="sec">Pagados</div><div class="cd list">${done.map(row).join('')}</div>` : ''}
      <button class="btn full" style="margin-top:14px;background:var(--cal);color:#1a1205" data-act="editFut">${I('plus', 18)}Añadir gasto futuro</button></div>`;
  };
  A.editFut = el => {
    const x = el.dataset.id ? M().future.find(f => f.id === el.dataset.id) : null;
    const d = x ? new Date(x.date) : new Date(Date.now() + 7 * C.DAY), iso = `${d.getFullYear()}-${C.pad(d.getMonth() + 1)}-${C.pad(d.getDate())}`;
    const { el: sh } = UI.sheet(`<div class="sh-h"><span class="ico" style="--c:var(--cal);width:46px;height:46px;border-radius:14px">${I('calplus', 21)}</span><div><b>${x ? 'Editar' : 'Nuevo'} gasto futuro</b><span class="mu sm">Te avisaré unos días antes</span></div></div>
      <label class="field"><span>Concepto</span><input name="n" value="${esc(x ? x.name : '')}" placeholder="Ej.: Billete de tren a casa"></label>
      <div class="two"><label class="field"><span>Importe</span><input name="a" inputmode="decimal" value="${x ? String(x.amount).replace('.', ',') : ''}" placeholder="0,00 €"></label><label class="field"><span>Fecha</span><input type="date" name="d" value="${iso}"></label></div>
      <label class="field"><span>Categoría</span><select name="c">${Object.entries(CATS).filter(([k]) => k !== 'ingreso').map(([k, v]) => `<option value="${k}" ${x && x.cat === k ? 'selected' : ''}>${v[0]}</option>`).join('')}</select></label>
      <button class="btn full" style="background:var(--cal);color:#1a1205" data-k="ok">${I('check', 18)}Guardar</button>
      ${x ? `<button class="btn full danger" style="margin-top:10px;height:48px;font-size:15.5px" data-k="del">${I('trash', 17)}Borrar</button>` : ''}`);
    sh.querySelector('[data-k=ok]').onclick = () => {
      const n = sh.querySelector('[name=n]').value.trim(), a = C.parseMoney(sh.querySelector('[name=a]').value), dv = sh.querySelector('[name=d]').value;
      if (!n || !(a > 0) || !dv) return UI.toast('Completa concepto, importe y fecha', 'x', 'var(--red)');
      const date = new Date(dv + 'T10:00:00').toISOString(), c = sh.querySelector('[name=c]').value;
      Store.update(s => { if (x) Object.assign(s.money.future.find(f => f.id === x.id), { name: n, amount: a, date, cat: c }); else s.money.future.push({ id: Store.id(), name: n, amount: a, date, cat: c, done: false }); });
      UI.close(); UI.toast('Guardado'); App.render();
    };
    const del = sh.querySelector('[data-k=del]');
    if (del) del.onclick = () => { Store.update(s => (s.money.future = s.money.future.filter(f => f.id !== x.id))); UI.close(); App.render(); };
  };
  A.futDone = el => { Store.update(s => { const f = s.money.future.find(x => x.id === el.dataset.id); f.done = !f.done; }); App.render(); };

  /* ---------------- LÍMITES Y SUSCRIPCIONES ---------------- */
  V.limites = () => {
    const m = M(), now = new Date(), left = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate();
    const warn = m.budgets.filter(b => b.limit && b.spent / b.limit >= .85).sort((a, b) => b.spent / b.limit - a.spent / a.limit)[0];
    const subsT = m.subs.reduce((a, x) => a + x.amount, 0);
    return `<div class="view sub">${V.nav('Dinero', '#/dinero', 'Límites', '', 'var(--fin)')}
      ${warn ? `<div class="cd row" style="margin-top:8px;padding:14px 16px;gap:12px;background:linear-gradient(150deg,#33240f,#17161b 70%);border-color:rgba(255,179,64,.35)"><span class="ico" style="--c:var(--cal)">${I('bell', 18)}</span><div class="grow" style="font-size:13.5px;line-height:1.4"><b>${esc(warn.name)} va al ${Math.round(warn.spent / warn.limit * 100)} %</b> y quedan ${left} días de mes. ${warn.spent < warn.limit ? `Te quedan ${C.money(warn.limit - warn.spent)} hasta el límite.` : `Te has pasado ${C.money(warn.spent - warn.limit)}.`}</div></div>` : ''}
      <div class="sec" style="text-transform:capitalize">${C.MESES[now.getMonth()]}<span>${C.money(m.budgets.reduce((a, b) => a + b.spent, 0), { cents: false })} / ${C.money(m.budgets.reduce((a, b) => a + b.limit, 0), { cents: false })}</span></div>
      <div class="cd list">${m.budgets.map(b => { const p = b.limit ? Math.min(100, Math.round(b.spent / b.limit * 100)) : 0; return `<div class="li tap" style="display:block;padding:13px 0" data-act="editLimit" data-id="${b.id}"><div class="row" style="justify-content:space-between;font-size:14.5px"><span class="row" style="gap:8px"><i style="width:9px;height:9px;border-radius:3px;background:${b.color}"></i>${esc(b.name)}</span><span><b style="font-weight:600">${C.money(b.spent, { cents: false })}</b><span class="mu"> / ${C.money(b.limit, { cents: false })}</span></span></div><div class="bar" style="margin-top:8px"><i style="width:${p}%;background:${p >= 85 ? '#ffb340' : b.color}"></i></div></div>`; }).join('')}</div>
      <div class="mu xs" style="text-align:center;margin-top:8px">Toca una categoría para cambiar su límite</div>
      <div class="sec">Suscripciones<span>${C.money(subsT)}/mes</span></div>
      <div class="cd list">${m.subs.slice().sort((a, b) => C.nextCharge(a.day) - C.nextCharge(b.day)).map(x => { const n = C.nextCharge(x.day), d = C.daysBetween(new Date(), n); return `<div class="li tap" data-act="editSub" data-id="${x.id}"><span class="ico s" style="--c:${x.color}">${I(x.icon, 16)}</span><div class="t"><b>${esc(x.name)}</b><span>Se cobra ${esc(C.relDay(n).toLowerCase())} · el día ${x.day} de cada mes</span></div>${d <= 2 ? `<span class="pill p-a">${d === 0 ? 'Hoy' : d === 1 ? 'Mañana' : 'En 2 días'}</span>` : ''}<b style="font-weight:600">${C.money(x.amount)}</b></div>`; }).join('')}</div>
      <div class="row mu xs" style="justify-content:center;margin-top:8px;gap:6px">${I('repeat', 13)}${C.money(subsT * 12, { cents: false })} al año</div>
      <button class="btn full" style="margin-top:14px" data-act="editSub">${I('plus', 18)}Añadir suscripción</button></div>`;
  };
  A.editLimit = el => {
    const b = M().budgets.find(x => x.id === el.dataset.id);
    const { el: sh } = UI.sheet(`<div class="sh-h"><span class="ico" style="--c:${b.color};width:46px;height:46px;border-radius:14px">${I(cat(b.id)[2], 21)}</span><div><b>Límite de ${esc(b.name.toLowerCase())}</b><span class="mu sm">Este mes llevas ${C.money(b.spent)}</span></div></div>
      <label class="field"><span>Límite mensual</span><input name="l" inputmode="decimal" value="${String(b.limit).replace('.', ',')}"></label>
      <button class="btn full" style="background:var(--fin);color:#05210f" data-k="ok">${I('check', 18)}Guardar</button>`);
    sh.querySelector('[data-k=ok]').onclick = () => { const l = C.parseMoney(sh.querySelector('[name=l]').value); if (!(l >= 0)) return; Store.update(s => (s.money.budgets.find(x => x.id === b.id).limit = l)); UI.close(); App.render(); };
  };
  A.editSub = el => {
    const x = el.dataset.id ? M().subs.find(s => s.id === el.dataset.id) : null;
    const icons = [['spark', '#d97757'], ['cloud', '#5ac8fa'], ['train', '#30d158'], ['note', '#1db954'], ['play', '#ff453a'], ['bag', '#ff9f0a'], ['repeat', '#bf5af2']];
    const { el: sh } = UI.sheet(`<div class="sh-h"><span class="ico" style="--c:var(--cal);width:46px;height:46px;border-radius:14px">${I('repeat', 21)}</span><div><b>${x ? 'Editar' : 'Nueva'} suscripción</b><span class="mu sm">Te aviso el día antes del cobro</span></div></div>
      <label class="field"><span>Nombre</span><input name="n" value="${esc(x ? x.name : '')}" placeholder="Ej.: Netflix"></label>
      <div class="two"><label class="field"><span>Importe al mes</span><input name="a" inputmode="decimal" value="${x ? String(x.amount).replace('.', ',') : ''}" placeholder="0,00 €"></label>
      <label class="field"><span>Día de cobro</span><select name="d">${Array.from({ length: 31 }, (_, i) => `<option ${x && x.day === i + 1 ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></label></div>
      <button class="btn full" style="background:var(--cal);color:#1a1205" data-k="ok">${I('check', 18)}Guardar</button>
      ${x ? `<button class="btn full danger" style="margin-top:10px;height:48px;font-size:15.5px" data-k="del">${I('trash', 17)}Borrar suscripción</button>` : ''}`);
    sh.querySelector('[data-k=ok]').onclick = () => {
      const n = sh.querySelector('[name=n]').value.trim(), a = C.parseMoney(sh.querySelector('[name=a]').value), d = +sh.querySelector('[name=d]').value;
      if (!n || !(a >= 0)) return UI.toast('Pon nombre e importe', 'x', 'var(--red)');
      Store.update(s => { if (x) Object.assign(s.money.subs.find(k => k.id === x.id), { name: n, amount: a, day: d }); else { const ic = icons[s.money.subs.length % icons.length]; s.money.subs.push({ id: Store.id(), name: n, amount: a, day: d, icon: ic[0], color: ic[1] }); } });
      UI.close(); UI.toast('Guardada'); App.render();
    };
    const del = sh.querySelector('[data-k=del]');
    if (del) del.onclick = () => { Store.update(s => (s.money.subs = s.money.subs.filter(k => k.id !== x.id))); UI.close(); App.render(); };
  };
})(window);
