/* MiCentro · cambios que puede hacer el chat. Puro: se prueba en Node.
   La nube devuelve ops: [{ op: 'evento.crear', … }]. Aquí se comprueban, se aplican y se guarda cómo deshacerlos.
   - Solo existe lo que está en esta lista. Nada de aquí envía ni sale del iPhone.
   - Lo que borra (ASK) no se aplica: queda esperando a que lo confirmes.
   - Lo que es un trabajo largo (RUN: mejorar una tarea, apuntes, cambiar la app) se devuelve para lanzarlo. */
(function (G) {
  'use strict';
  const uid = () => Math.random().toString(36).slice(2, 10);
  const r2 = n => Math.round(n * 100) / 100;
  const flat = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const bad = m => { const e = new Error(m); e.op = true; throw e; };
  const txt = (v, what, max = 140) => { const t = String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); if (!t) bad(`Falta ${what}`); return t.slice(0, max); };
  const num = (v, what) => { const n = typeof v === 'number' ? v : parseFloat(String(v).replace(',', '.')); if (!isFinite(n) || Math.abs(n) > 1e6) bad(`${what} no es un número válido`); return r2(n); };
  const pos = (v, what) => { const n = num(v, what); if (!(n > 0)) bad(`${what} tiene que ser mayor que cero`); return n; };
  const date = (v, what = 'la fecha') => { const d = new Date(/^\d{4}-\d\d-\d\d$/.test(v) ? v + 'T09:00:00' : v); if (isNaN(d) || Math.abs(d - Date.now()) > 5 * 365 * 864e5) bad(`No entiendo ${what}`); return d.toISOString(); };
  const eur = n => (G.Core ? G.Core.money(n) : n.toFixed(2) + ' €');
  const day = d => (G.Core ? G.Core.relDay(d).toLowerCase() : d.slice(0, 10));

  const get = (s, path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), s);
  const set = (s, path, v) => { const k = path.split('.'), last = k.pop(), o = k.reduce((a, x) => (a[x] = a[x] || {}), s); if (v === undefined) delete o[last]; else o[last] = v; };
  const copy = o => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));
  const find = (s, path, id, what) => (get(s, path) || []).find(x => x.id === id) || bad(`No encuentro ${what}`);

  /* ---------- movimientos: tocan saldo, límite y totales del mes ---------- */
  const sameMonth = (d, now) => { d = new Date(d); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); };
  function effect(s, x, k, now) {
    const m = s.money; m.balance = r2(m.balance + k * x.amount); if (!sameMonth(x.date, now)) return;
    if (x.amount < 0) { const b = m.budgets.find(v => v.id === x.cat); if (b) b.spent = Math.max(0, r2(b.spent - k * x.amount)); m.spent = Math.max(0, r2((m.spent || 0) - k * x.amount)); }
    else m.income = Math.max(0, r2((m.income || 0) + k * x.amount));
  }
  function addMove(s, x, now = new Date()) { const m = s.money, i = m.movements.findIndex(v => new Date(v.date) <= new Date(x.date)); m.movements.splice(i < 0 ? m.movements.length : i, 0, x); effect(s, x, 1, now); return x; }
  function delMove(s, id, now = new Date()) { const m = s.money, x = m.movements.find(v => v.id === id); if (!x) return null; m.movements = m.movements.filter(v => v.id !== id); effect(s, x, -1, now); return x; }

  /* ---------- ayudas para crear, cambiar y borrar con vuelta atrás ---------- */
  const create = (s, path, item) => { const l = get(s, path) || []; if (!get(s, path)) set(s, path, l); l.push(item); return { t: 'del', path, id: item.id }; };
  const change = (s, path, x, diff) => { const u = { t: 'put', path, item: copy(x) }; Object.assign(x, diff); return u; };
  const drop = (s, path, x) => { const l = get(s, path), at = l.indexOf(x), u = { t: 'put', path, item: copy(x), at }; set(s, path, l.filter(v => v !== x)); return u; };
  const put = (s, path, v) => { const u = { t: 'set', path, v: copy(get(s, path)) }; set(s, path, v); return u; };
  const pick = (o, spec) => { const d = {}; for (const k in spec) if (o[k] !== undefined && o[k] !== null) d[k] = spec[k](o[k]); return Object.keys(d).length ? d : bad('No me has dicho qué cambiar'); };

  const EV = ['exam', 'deadline', 'talk', 'class', 'study', 'personal'];
  const CAT = { comida: 'Comida', ocio: 'Ocio', transporte: 'Transporte', otros: 'Otros' };
  const cat = v => (CAT[v] ? v : bad('Esa categoría no existe'));
  const mine = e => (['gcal', 'canvas', 'gmail'].includes(e.source) ? bad(`«${e.title}» viene de ${e.source === 'canvas' ? 'Canvas' : 'tu Google Calendar'}: cámbialo allí y aquí se actualiza solo`) : e);
  const student = (s, n) => { const w = flat(n), l = s.money.owed; return l.find(x => x.id === n) || l.find(x => flat(x.student) === w) || l.find(x => w && flat(x.student).startsWith(w)) || bad(`No tengo a «${n}» entre tus alumnos`); };
  const TABS = { panel: 'Inicio', correo: 'Correo', uni: 'Uni', dinero: 'Dinero', agenda: 'Agenda' };
  const HOME = { resumen: 'Resumen', cifras: 'Cifras', proximo: 'Próximamente', hoy: 'Por hacer', apuntes: 'Seguir estudiando', dinero: 'Dinero', archivos: 'Nuevo en Canvas' };
  /* paletas: clave, nombre y de qué está hecha. Los colores están en css/app.css */
  const COLORS = { grafito: ['Grafito', 'Grafito, marfil y oro, como el icono'], blanco: ['Océano', 'Azul, blanco y coral'], moca: ['Moca', 'Arena, verde moca y espresso'], esmeralda: ['Esmeralda', 'Esmeralda, blanco y tangerina'], arena: ['Arena', 'Arena suave, marrón y rojo'], burdeos: ['Burdeos', 'Burdeos, crema y oro viejo'], invierno: ['Invierno', 'Hielo, pizarra y rojo baya'], volcan: ['Volcán', 'Obsidiana, ceniza y lava'], atardecer: ['Atardecer', 'Terracota, miel y crema'], noche: ['Noche', 'Azul muy oscuro, para descansar la vista'] };
  const order = (v, all) => { const k = Object.keys(all), l = (Array.isArray(v) ? v : [v]).map(flat).filter((x, i, a) => k.includes(x) && a.indexOf(x) === i); return l.length ? l.concat(k.filter(x => !l.includes(x))) : bad('No reconozco esas secciones'); };

  /* cada una devuelve { text, undo: [...] } */
  const DO = {
    'evento.crear': (s, o) => { const e = { id: uid(), title: txt(o.title, 'el título'), type: EV.includes(o.type) ? o.type : 'personal', start: date(o.start), source: 'manual' }; if (o.end) e.end = date(o.end, 'la hora de fin'); if (o.place) e.place = txt(o.place, 'el lugar', 80); return { text: `«${e.title}» en tu agenda, ${day(e.start)}`, undo: [create(s, 'events', e)] }; },
    'evento.cambiar': (s, o) => { const e = mine(find(s, 'events', o.id, 'ese evento')), d = pick(o, { title: v => txt(v, 'el título'), type: v => (EV.includes(v) ? v : 'personal'), start: v => date(v), end: v => date(v, 'la hora de fin'), place: v => txt(v, 'el lugar', 80) }); if (d.start && !d.end && e.end) d.end = new Date(+new Date(d.start) + (new Date(e.end) - new Date(e.start))).toISOString(); const u = change(s, 'events', e, d); return { text: `«${e.title}» cambiado${d.start ? `: ahora es ${day(e.start)}` : ''}`, undo: [u] }; },
    'evento.borrar': (s, o) => { const e = mine(find(s, 'events', o.id, 'ese evento')); return { text: `«${e.title}» quitado de tu agenda`, undo: [drop(s, 'events', e)] }; },

    'tarea.crear': (s, o) => { const t = { id: 'mia-' + uid(), mine: true, title: txt(o.title, 'el título'), subject: s.subjects.some(x => x.id === String(o.subject)) ? String(o.subject) : '', due: date(o.due, 'la fecha de entrega'), format: o.format ? txt(o.format, 'el formato', 200) : '', tags: [], status: 'todo', icon: 'pen' }; return { text: `Tarea «${t.title}» para ${day(t.due)}`, undo: [create(s, 'tasks', t)] }; },
    'tarea.cambiar': (s, o) => { const t = find(s, 'tasks', o.id, 'esa tarea'); if (!t.mine) bad(`«${t.title}» es de Canvas: la fecha y el título los pone el profesor`); const d = pick(o, { title: v => txt(v, 'el título'), due: v => date(v, 'la fecha de entrega'), format: v => txt(v, 'el formato', 200) }); const u = change(s, 'tasks', t, d); return { text: `Tarea «${t.title}» cambiada`, undo: [u] }; },
    'tarea.hecha': (s, o) => { const t = find(s, 'tasks', o.id, 'esa tarea'), h = o.hecha !== false; const u = change(s, 'tasks', t, { status: h ? 'sent' : t.result ? 'review' : 'todo' }); return { text: h ? `«${t.title}» marcada como hecha (en Canvas no se entrega nada)` : `«${t.title}» vuelve a estar pendiente`, undo: [u] }; },
    'tarea.borrar': (s, o) => { const t = find(s, 'tasks', o.id, 'esa tarea'); if (!t.mine) bad(`«${t.title}» es de Canvas y no se puede borrar`); return { text: `Tarea «${t.title}» borrada`, undo: [drop(s, 'tasks', t)] }; },

    'movimiento.crear': (s, o) => { const a = num(o.amount, 'El importe'); if (!a) bad('Falta el importe'); const x = { id: uid(), name: txt(o.name, 'el concepto', 80), cat: a > 0 ? 'ingreso' : cat(o.cat || 'otros'), amount: a, date: o.date ? date(o.date) : new Date().toISOString() }; addMove(s, x); return { text: `${a > 0 ? 'Ingreso' : 'Gasto'} apuntado: ${x.name}, ${eur(Math.abs(a))}`, undo: [{ t: 'mov-', id: x.id }] }; },
    'movimiento.cambiar': (s, o) => { const x = find(s, 'money.movements', o.id, 'ese movimiento'), d = pick(o, { name: v => txt(v, 'el concepto', 80), amount: v => num(v, 'El importe'), cat: v => (v === 'ingreso' ? v : cat(v)), date: v => date(v) }), n = Object.assign({}, x, d); if (!n.amount) bad('Falta el importe'); n.cat = n.amount > 0 ? 'ingreso' : CAT[n.cat] ? n.cat : 'otros'; const old = copy(x); delMove(s, x.id); addMove(s, n); return { text: `${n.name}: ${eur(n.amount)}${n.amount < 0 ? ' en ' + CAT[n.cat] : ''}`, undo: [{ t: 'mov+', item: old }, { t: 'mov-', id: x.id }] }; },
    'movimiento.borrar': (s, o) => { const x = copy(find(s, 'money.movements', o.id, 'ese movimiento')); delMove(s, x.id); return { text: `${x.name} (${eur(x.amount)}) borrado`, undo: [{ t: 'mov+', item: x }] }; },
    'saldo.poner': (s, o) => { const b = num(o.balance, 'El saldo'), u = [put(s, 'money.balance', b), put(s, 'money.updated', new Date().toISOString())]; return { text: `Saldo puesto en ${eur(b)}`, undo: u }; },
    'limite.poner': (s, o) => { const b = find(s, 'money.budgets', o.cat, 'esa categoría'), l = num(o.limit, 'El límite'); if (l < 0) bad('El límite no puede ser negativo'); const was = b.limit, u = change(s, 'money.budgets', b, { limit: l }); u.only = ['limit']; return { text: `Límite de ${b.name}: de ${eur(was)} a ${eur(l)}`, undo: [u] }; },
    'suscripcion.crear': (s, o) => { const x = { id: uid(), name: txt(o.name, 'el nombre', 60), amount: pos(o.amount, 'El importe'), day: Math.min(31, Math.max(1, Math.round(num(o.day || 1, 'El día')))), icon: 'repeat', color: '#64d2ff' }; return { text: `Suscripción ${x.name}: ${eur(x.amount)} el día ${x.day}`, undo: [create(s, 'money.subs', x)] }; },
    'suscripcion.cambiar': (s, o) => { const x = find(s, 'money.subs', o.id, 'esa suscripción'), u = change(s, 'money.subs', x, pick(o, { name: v => txt(v, 'el nombre', 60), amount: v => pos(v, 'El importe'), day: v => Math.min(31, Math.max(1, Math.round(num(v, 'El día')))) })); return { text: `${x.name}: ${eur(x.amount)} el día ${x.day}`, undo: [u] }; },
    'suscripcion.borrar': (s, o) => { const x = find(s, 'money.subs', o.id, 'esa suscripción'); return { text: `Suscripción ${x.name} quitada`, undo: [drop(s, 'money.subs', x)] }; },
    'futuro.crear': (s, o) => { const x = { id: uid(), name: txt(o.name, 'el concepto', 80), amount: pos(o.amount, 'El importe'), date: date(o.date), cat: cat(o.cat || 'otros'), done: false }; return { text: `Gasto previsto: ${x.name}, ${eur(x.amount)}, ${day(x.date)}`, undo: [create(s, 'money.future', x)] }; },
    'futuro.cambiar': (s, o) => { const x = find(s, 'money.future', o.id, 'ese gasto previsto'), u = change(s, 'money.future', x, pick(o, { name: v => txt(v, 'el concepto', 80), amount: v => pos(v, 'El importe'), date: v => date(v), cat, done: v => !!v })); return { text: `${x.name}: ${eur(x.amount)}, ${day(x.date)}`, undo: [u] }; },
    'futuro.borrar': (s, o) => { const x = find(s, 'money.future', o.id, 'ese gasto previsto'); return { text: `${x.name} quitado de gastos previstos`, undo: [drop(s, 'money.future', x)] }; },
    'alumno.crear': (s, o) => { const x = { id: uid(), student: txt(o.name, 'el nombre', 60), subject: o.subject ? txt(o.subject, 'la asignatura', 60) : 'Clases', rate: pos(o.rate, 'El precio por hora'), classes: [] }; if (s.money.owed.some(k => flat(k.student) === flat(x.student))) bad(`${x.student} ya está entre tus alumnos`); return { text: `${x.student} añadido, a ${eur(x.rate)}/h`, undo: [create(s, 'money.owed', x)] }; },
    'alumno.borrar': (s, o) => { const x = student(s, o.alumno || o.id); return { text: `${x.student} y sus clases, borrados`, undo: [drop(s, 'money.owed', x)] }; },
    'clase.crear': (s, o) => { const x = student(s, o.alumno), h = pos(o.hours || 1, 'Las horas'); if (h > 12) bad('Son demasiadas horas'); const c = { id: uid(), date: o.date ? date(o.date) : new Date().toISOString(), hours: h, paid: false }; const u = change(s, 'money.owed', x, { classes: x.classes.concat(c) }); return { text: `Clase con ${x.student}: ${String(h).replace('.', ',')} h, ${eur(h * x.rate)} por cobrar`, undo: [u] }; },
    'clase.cobrar': (s, o) => { const x = student(s, o.alumno), due = r2(x.classes.filter(c => !c.paid).reduce((a, c) => a + c.hours * x.rate, 0)); if (!due) bad(`${x.student} no te debe nada`); const u = change(s, 'money.owed', x, { classes: x.classes.map(c => Object.assign({}, c, { paid: true })) }), m = addMove(s, { id: uid(), name: `Clases · ${x.student}`, cat: 'ingreso', amount: due, date: new Date().toISOString() }); return { text: `${x.student} te ha pagado ${eur(due)}`, undo: [u, { t: 'mov-', id: m.id }] }; },

    'nota.poner': (s, o) => { const g = (s.grades || []).find(x => x.id === String(o.curso)) || bad('No tengo notas de esa asignatura'), v = num(o.nota, 'La nota'); if (v < 0 || v > 10) bad('La nota va de 0 a 10'); const it = (g.items || []).find(i => i.id === o.prueba), pt = (g.parts || []).find(p => 'p:' + p.id === o.prueba); if (!it && !pt) bad('No encuentro esa prueba'); const path = 'gradeEdit.' + g.id, e = copy(get(s, path)) || {}, k = o.simular ? 'sim' : 'real'; e[k] = Object.assign({}, e[k], { [o.prueba]: v }); const u = put(s, path, e); return { text: `${(it || pt).name}: ${String(v).replace('.', ',')}${o.simular ? ' (simulada)' : ''}`, undo: [u] }; },
    'recordar': (s, o) => { const a = ['mail', 'uni', 'money', 'cal'].includes(o.agent) ? o.agent : 'uni', t = txt(o.text, 'qué recordar', 160); if (!G.Learn) bad('Ahora no puedo'); const r = G.Learn.addRule(s, a, t); return { text: `Lo recordaré: ${t}`, undo: [{ t: 'rule', id: r.id }] }; },

    'app.pestanas': (s, o) => { const l = order(o.orden, TABS); return { text: `Pestañas: ${l.map(x => TABS[x]).join(', ')}`, undo: [put(s, 'ui.tabs', l)] }; },
    'app.inicio': (s, o) => { const u = [], out = []; if (o.orden) { const l = order(o.orden, HOME); u.push(put(s, 'ui.home', l)); out.push(`primero ${HOME[l[0]]}`); } if (o.ocultar) { const h = [].concat(o.ocultar).map(flat).filter(x => HOME[x]); u.push(put(s, 'ui.hide', h)); out.push(h.length ? 'sin ' + h.map(x => HOME[x]).join(', ') : 'con todo a la vista'); } if (!u.length) bad('No me has dicho qué cambiar'); return { text: `Inicio: ${out.join(' y ')}`, undo: u }; },
    'app.arranque': (s, o) => { const k = flat(o.pestana); if (!TABS[k]) bad('No reconozco esa pestaña'); return { text: `La app se abrirá en ${TABS[k]}`, undo: [put(s, 'ui.start', k)] }; },
    'app.color': (s, o) => { const c0 = flat(o.color), k = { claro: 'blanco', blanca: 'blanco', oscuro: 'noche', negro: 'noche', negra: 'noche', icono: 'grafito', gris: 'grafito', marfil: 'grafito', oro: 'grafito', dorado: 'grafito', dorada: 'grafito', oceano: 'blanco', azul: 'blanco', coral: 'blanco', verde: 'esmeralda', tangerina: 'esmeralda', espresso: 'moca', marron: 'arena', rojo: 'arena', vino: 'burdeos', invernal: 'invierno', hielo: 'invierno', volcanica: 'volcan', volcanico: 'volcan', lava: 'volcan', otono: 'volcan', otonal: 'volcan', calida: 'atardecer', calido: 'atardecer', terracota: 'atardecer', miel: 'atardecer' }[c0] || c0; if (!COLORS[k]) bad(`Colores posibles: ${Object.keys(COLORS).join(', ')}`); return { text: `Color de la app: ${COLORS[k][0]}`, undo: [put(s, 'ui.color', k)] }; },
  };
  const ASK = { 'evento.borrar': ['events', 'title'], 'tarea.borrar': ['tasks', 'title'], 'movimiento.borrar': ['money.movements', 'name'], 'suscripcion.borrar': ['money.subs', 'name'], 'futuro.borrar': ['money.future', 'name'], 'alumno.borrar': ['money.owed', 'student'] };
  const RUN = {
    'trabajo.mejorar': (s, o) => { const t = find(s, 'tasks', o.tarea, 'ese trabajo'); if (!t.result) bad(`«${t.title}» aún no está hecha`); if (t.status === 'working') bad('Ya estoy con esa tarea'); return { kind: 'mejorar', id: t.id, instr: txt(o.instrucciones, 'qué cambiar', 1500), text: `Rehaciendo «${t.title}»` }; },
    'apuntes.crear': (s, o) => { const c = s.subjects.find(x => x.id === String(o.curso)) || bad('No sé de qué asignatura quieres los apuntes'); const have = new Set(s.materials.map(m => m.id)); return { kind: 'apuntes', subject: c.id, materials: [].concat(o.materiales || []).filter(m => have.has(m)).slice(0, 12), instr: txt(o.instrucciones, 'cómo los quieres', 3000), text: 'Haciendo tus apuntes' }; },
    'apuntes.cambiar': (s, o) => { const n = (s.notes || []).find(x => x.id === o.apuntes) || bad('No encuentro esos apuntes'); const p = o.parte && G.Notes ? G.Notes.subs(n).find(x => x.id === o.parte) : null; return { kind: 'parte', id: n.id, part: p ? p.id : '', instr: txt(o.instrucciones, 'qué cambiar', 1500), text: `Cambiando ${p ? `el ${p.n || p.title}` : `«${n.title}»`}` }; },
    'app.cambiar': (s, o) => ({ kind: 'app', instr: txt(o.pedido, 'qué cambiar', 2000), text: 'Preparando el cambio en la app' }),
  };

  function one(s, o) { const f = DO[o.op]; if (!f) bad('Eso no lo sé hacer todavía'); return f(s, o); }
  /* aplica la lista: lo que falla no estropea lo demás */
  function apply(s, ops, confirmed) {
    const r = { done: [], undo: [], ask: [], run: [], skip: [] };
    (Array.isArray(ops) ? ops : []).slice(0, 25).forEach(o => {
      if (!o || typeof o.op !== 'string') return;
      const keep = JSON.stringify(s.money);
      try {
        if (Object.prototype.hasOwnProperty.call(RUN, o.op)) return r.run.push(RUN[o.op](s, o));
        if (Object.prototype.hasOwnProperty.call(ASK, o.op) && !confirmed) { const [p, k] = ASK[o.op], x = o.op === 'alumno.borrar' ? student(s, o.alumno || o.id) : find(s, p, o.id, 'lo que quieres borrar'); if (p === 'events') mine(x); return r.ask.push({ op: Object.assign({}, o), text: String(x[k]) }); }
        if (!Object.prototype.hasOwnProperty.call(DO, o.op)) bad('Eso no lo sé hacer todavía');
        const x = one(s, o); r.done.push(x.text); r.undo = x.undo.slice().reverse().concat(r.undo);
      } catch (e) { if (!e.op) { if (G.console) console.error(e); s.money = JSON.parse(keep); } r.skip.push(e.op ? e.message : 'Algo ha fallado con uno de los cambios'); }
    });
    return r;
  }
  function undo(s, list) {
    (list || []).forEach(u => {
      if (u.t === 'mov-') delMove(s, u.id);
      else if (u.t === 'mov+') { if (!s.money.movements.some(x => x.id === u.item.id)) addMove(s, copy(u.item)); else { delMove(s, u.item.id); addMove(s, copy(u.item)); } }
      else if (u.t === 'del') set(s, u.path, (get(s, u.path) || []).filter(x => x.id !== u.id));
      else if (u.t === 'put') { const l = get(s, u.path) || [], i = l.findIndex(x => x.id === u.item.id); if (i >= 0) l[i] = u.only ? Object.assign({}, l[i], u.only.reduce((a, k) => (a[k] = u.item[k], a), {})) : copy(u.item); else l.splice(u.at == null ? l.length : u.at, 0, copy(u.item)); set(s, u.path, l); }
      else if (u.t === 'set') set(s, u.path, copy(u.v));
      else if (u.t === 'rule' && s.memory && s.memory.rules) s.memory.rules = s.memory.rules.filter(x => x.id !== u.id);
    });
    return s;
  }

  /* ---------- lo que la nube necesita saber para poder cambiar cosas (con sus ids) ---------- */
  function context(s, max = 42000) {
    const m = s.money, now = Date.now(), near = (s.events || []).filter(e => new Date(e.start) > now - 2 * 864e5).sort((a, b) => new Date(a.start) - new Date(b.start));
    const c = (ev, mv, sub) => ({
      asignaturas: s.subjects.map(x => ({ id: x.id, name: x.name })),
      tareas: s.tasks.slice(0, 40).map(t => ({ id: t.id, title: t.title, subject: t.subject, due: t.due, estado: t.status, mia: !!t.mine, archivo: t.result && t.result.file ? t.result.file.name : undefined })),
      eventos: near.slice(0, ev).map(e => ({ id: e.id, title: e.title, type: e.type, start: e.start, end: e.end, place: e.place, de: e.source })),
      dinero: { saldo: m.balance, limites: m.budgets.map(b => ({ cat: b.id, limit: b.limit, gastado: b.spent })), movimientos: m.movements.slice(0, mv).map(x => ({ id: x.id, name: x.name, cat: x.cat, amount: x.amount, date: x.date })),
        suscripciones: m.subs.map(x => ({ id: x.id, name: x.name, amount: x.amount, day: x.day })), futuros: m.future.filter(x => !x.done).map(x => ({ id: x.id, name: x.name, amount: x.amount, date: x.date, cat: x.cat })),
        alumnos: m.owed.map(x => ({ id: x.id, name: x.student, rate: x.rate, debe: r2(x.classes.filter(k => !k.paid).reduce((a, k) => a + k.hours * x.rate, 0)) })) },
      notas: (s.grades || []).map(g => ({ curso: g.id, pruebas: (g.items || []).map(i => ({ id: i.id, name: i.name, nota: i.grade })).concat((g.parts || []).filter(p => !(g.items || []).some(i => i.part === p.id)).map(p => ({ id: 'p:' + p.id, name: p.name }))) })),
      apuntes: (s.notes || []).map(n => ({ id: n.id, title: n.title, curso: n.subject, partes: sub ? n.temas.reduce((a, t) => a.concat(t.subs.map(x => ({ id: x.id, n: x.n, title: x.title }))), []) : undefined })),
      app: { pestanas: (s.ui && s.ui.tabs) || Object.keys(TABS), inicio: (s.ui && s.ui.home) || Object.keys(HOME), ocultas: (s.ui && s.ui.hide) || ['resumen'], color: (s.ui && s.ui.color) || 'blanco' },
    });
    for (const [e, v, p] of [[80, 40, 1], [40, 20, 1], [25, 12, 0], [10, 5, 0]]) { const o = c(e, v, p); if (JSON.stringify(o).length <= max) return o; }
    return c(5, 3, 0);
  }

  G.Ops = { apply, undo, context, addMove, delMove, TABS, HOME, COLORS, list: () => Object.keys(DO).concat(Object.keys(RUN)) };
})(typeof window !== 'undefined' ? window : globalThis);
