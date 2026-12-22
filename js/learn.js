/* MiCentro · memoria de los agentes.
   Los agentes aprenden de lo que haces (no de lo que dices que harías):
   - Correo: tu forma de saludar y despedirte, si prefieres respuestas más cortas,
     a quién respondes siempre y qué remitentes no te importan.
   - Dinero: en qué categoría va cada comercio.
   - Agenda: qué tipo de avisos detectados descartas.
   - Universidad: cuánto se desvía la nota estimada de tus notas reales.
   Además puedes enseñarles reglas a mano. Todo se guarda en el móvil y se manda
   a los agentes de la nube con cada encargo (Learn.forAgent).
   Funciones puras sobre el estado: se prueban en Node (tests/learn.test.js). */
(function (G) {
  'use strict';
  const MIN = 2;  // veces que hay que ver algo para aplicarlo solo
  const AGENTS = { mail: 'Correo', money: 'Dinero', cal: 'Agenda', uni: 'Universidad' };

  const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\b(compra|pago|en|tarjeta|tpv|bizum|recibo|de|del|la|el|los|las|s\.?l\.?|s\.?a\.?)\b/g, ' ')
    .replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const merchantKey = t => norm(t).split(' ').slice(0, 2).join(' ');
  const STOP = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'y', 'con', 'para', 'por', 'un', 'una', 'al', 'a', 'en']);
  const titleKey = t => (norm(t).split(' ').find(w => w.length > 3 && !STOP.has(w)) || norm(t));
  const lines = t => String(t || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean);
  const isShort = l => l && l.length <= 48 && !/[?]/.test(l);
  const greetOf = t => { const l = lines(t)[0]; return isShort(l) && /[,:!]$/.test(l) ? l : null; };
  const signOf = t => { const L = lines(t); if (L.length < 2) return null; const l = L[L.length - 1]; return isShort(l) && !/[.:]$/.test(l) ? l : null; };
  const bump = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; return o[k]; };
  const top = o => Object.entries(o || {}).sort((a, b) => b[1] - a[1])[0] || null;
  const r1 = n => Math.round(n * 10) / 10;
  const CATN = { comida: 'Comida', ocio: 'Ocio', transporte: 'Transporte', otros: 'Otros' };
  const catName = c => CATN[c] || c;
  /* la palabra clave tal como aparece en el título (con tildes) */
  const titleWord = (t, k) => String(t).split(/\s+/).find(w => norm(w) === k) || k;

  function init(s) {
    const m = s.memory || (s.memory = {});
    m.mail = m.mail || { greet: {}, sign: {}, ratios: [], senders: {} };
    m.money = m.money || { cats: {} };
    m.cal = m.cal || { reject: {}, accept: {} };
    m.cal.labels = m.cal.labels || {};
    m.uni = m.uni || { grades: [] };
    m.rules = m.rules || [];
    return m;
  }

  /* ---------- Correo ---------- */
  /* Comparas el borrador del agente con lo que de verdad envías */
  function draftSent(s, mail, before, after) {
    const m = init(s).mail, learned = [];
    const g0 = greetOf(before) && templ(greetOf(before)), g1 = greetOf(after) && templ(greetOf(after)), f0 = signOf(before), f1 = signOf(after);
    if (g1 && g1 !== g0) { if (bump(m.greet, g1) === MIN) learned.push(`Saludas con «${showGreet(g1)}»`); }
    else if (g1) bump(m.greet, g1, .5);
    if (f1 && f1 !== f0) { if (bump(m.sign, f1) === MIN) learned.push(`Te despides con «${f1}»`); }
    else if (f1) bump(m.sign, f1, .5);
    if (before && after) { m.ratios.push(r1(after.length / before.length)); m.ratios = m.ratios.slice(-10); }
    const k = norm(mail.from); if (k) { if (bump(m.senders, k, 1) === MIN) learned.push(`${mail.from} es importante para ti`); }
    return learned;
  }
  function notImportant(s, mail) {
    const m = init(s).mail, k = norm(mail.from);
    m.senders[k] = Math.min(0, m.senders[k] || 0) - MIN;
    return [`Los correos de ${mail.from} no son urgentes`];
  }
  /* remitentes que has salvado al limpiar: no se vuelven a proponer */
  function keepSender(s, i) { const m = init(s).mail; (m.keep = m.keep || {})[i.email.toLowerCase()] = i.from; }
  const muted = (s, from) => (init(s).mail.senders[norm(from)] || 0) <= -MIN;
  const prefersShort = s => { const r = init(s).mail.ratios; if (r.length < MIN) return false; return r.reduce((a, x) => a + x, 0) / r.length < .8; };
  /* Ajusta un borrador nuevo a tu estilo (solo con lo visto al menos MIN veces) */
  function styleDraft(s, text) {
    const m = init(s).mail; let L = String(text || '').split('\n');
    const g = top(m.greet), f = top(m.sign);
    if (g && g[1] >= MIN && greetOf(text)) { const i = L.findIndex(x => x.trim()); L[i] = adaptGreet(g[0], L[i]); }
    if (f && f[1] >= MIN && signOf(text)) { for (let i = L.length - 1; i >= 0; i--) if (L[i].trim()) { L[i] = f[0]; break; } }
    return L.join('\n');
  }
  /* El saludo se guarda como plantilla: «Hola Laura,» -> «Hola {n},» */
  const SAL = /^((?:¡\s*)?(?:hola|buenos d[ií]as|buenas(?: tardes| noches)?|querid[oa]|estimad[oa]))([,\s]+)([A-ZÁÉÍÓÚÑ][\wáéíóúñ]+)/i;
  const templ = g => g.replace(SAL, (_, a, sep) => a + sep + '{n}');
  const nameIn = l => (String(l).match(SAL) || [])[3];
  function adaptGreet(tpl, current) {
    if (!tpl.includes('{n}')) return tpl;
    const n = nameIn(current); return n ? tpl.replace('{n}', n) : current;
  }
  const showGreet = g => g.replace('{n}', '+ nombre');

  /* Ordena los urgentes: primero a quien respondes siempre; los silenciados salen */
  function triage(s) {
    const mail = s.mail; if (!mail || !mail.urgent) return 0;
    const out = mail.urgent.filter(x => muted(s, x.from));
    if (out.length) { mail.urgent = mail.urgent.filter(x => !muted(s, x.from)); mail.ignorable = (mail.ignorable || 0) + out.length; }
    const sc = x => init(s).mail.senders[norm(x.from)] || 0;
    mail.urgent.sort((a, b) => sc(b) - sc(a));
    mail.urgent.forEach(x => { if (x.draft && !x.styled) { x.draft = styleDraft(s, x.draft); x.styled = true; } });
    return out.length;
  }

  /* ---------- Dinero ---------- */
  const catFor = (s, name) => { const k = merchantKey(name); if (!k) return null; const e = init(s).money.cats[k]; return e && e.n >= 1 ? e.cat : null; };
  function teachCat(s, name, cat) {
    const c = init(s).money.cats, k = merchantKey(name); if (!k || cat === 'ingreso') return [];
    const was = c[k] && c[k].cat;
    c[k] = { cat, n: was === cat ? c[k].n + 1 : 1, label: name };
    return was === cat ? [] : [`«${name}» va en ${catName(cat)}`];
  }

  /* ---------- Agenda ---------- */
  function detected(s, det, ok) {
    const m = init(s).cal, k = titleKey(det.title);
    m.labels[k] = titleWord(det.title, k).toLowerCase();
    if (ok) { bump(m.accept, k); m.reject[k] = 0; return []; }
    return bump(m.reject, k) === MIN ? [`No te interesan los avisos de «${m.labels[k]}»`] : [];
  }
  const skipDetected = (s, det) => (init(s).cal.reject[titleKey(det.title)] || 0) >= MIN;
  function cleanDetected(s) { const n = s.detected.length; s.detected = s.detected.filter(d => !skipDetected(s, d)); return n - s.detected.length; }

  /* ---------- Universidad ---------- */
  function realGrade(s, est, real) {
    const g = init(s).uni.grades; g.push({ est, real, at: new Date().toISOString() }); init(s).uni.grades = g.slice(-12);
    return g.length === MIN ? ['Ajusto la nota estimada con tus notas reales'] : [];
  }
  const gradeBias = s => { const g = init(s).uni.grades; if (g.length < MIN) return 0; return r1(g.reduce((a, x) => a + (x.real - x.est), 0) / g.length); };
  const adjustGrade = (s, est) => Math.max(0, Math.min(10, r1(est + gradeBias(s))));

  /* ---------- Reglas (vista "Memoria") ---------- */
  function addRule(s, agent, text) { const t = String(text || '').trim(); if (!t || !AGENTS[agent]) return null; const r = { id: 'r' + Date.now().toString(36), agent, text: t, at: new Date().toISOString() }; init(s).rules.push(r); return r; }
  /* Todo lo aprendido, como frases. key permite olvidarlo. */
  function rules(s) {
    const m = init(s), out = [];
    const g = top(m.mail.greet), f = top(m.mail.sign);
    if (g && g[1] >= 1) out.push({ key: 'mail.greet', agent: 'mail', text: `Saludas con «${showGreet(g[0])}»`, n: Math.floor(g[1]), on: g[1] >= MIN });
    if (f && f[1] >= 1) out.push({ key: 'mail.sign', agent: 'mail', text: `Te despides con «${f[0]}»`, n: Math.floor(f[1]), on: f[1] >= MIN });
    if (prefersShort(s)) out.push({ key: 'mail.short', agent: 'mail', text: 'Prefieres respuestas más cortas y directas', n: m.mail.ratios.length, on: true });
    Object.entries(m.mail.senders).forEach(([k, v]) => {
      if (v >= MIN) out.push({ key: 'mail.sender:' + k, agent: 'mail', text: `Respondes siempre a ${cap(k)}: va primero`, n: v, on: true });
      if (v <= -MIN) out.push({ key: 'mail.sender:' + k, agent: 'mail', text: `Lo de ${cap(k)} no es urgente`, n: 1, on: true });
    });
    Object.entries(m.mail.keep || {}).forEach(([k, v]) => out.push({ key: 'mail.keep:' + k, agent: 'mail', text: `No borres nada de ${v} (${k})`, n: 1, on: true }));
    Object.entries(m.money.cats).forEach(([k, v]) => { out.push({ key: 'money.cat:' + k, agent: 'money', text: `«${v.label}» va en ${catName(v.cat)}`, n: v.n, on: true }); });
    Object.entries(m.cal.reject).forEach(([k, v]) => { if (v >= 1) out.push({ key: 'cal.reject:' + k, agent: 'cal', text: `No te interesan los avisos de «${m.cal.labels[k] || k}»`, n: v, on: v >= MIN }); });
    const b = gradeBias(s);
    if (b) out.push({ key: 'uni.grade', agent: 'uni', text: `Mis notas estimadas salen ${Math.abs(b).toString().replace('.', ',')} ${b < 0 ? 'altas' : 'bajas'}: las corrijo`, n: m.uni.grades.length, on: true });
    m.rules.forEach(r => out.push({ key: 'rule:' + r.id, agent: r.agent, text: r.text, n: 0, on: true, manual: true }));
    return out;
  }
  function forget(s, key) {
    const m = init(s), [kind, arg] = key.split(/:(.*)/s);
    if (kind === 'rule') m.rules = m.rules.filter(r => r.id !== arg);
    else if (kind === 'mail.greet') m.mail.greet = {};
    else if (kind === 'mail.sign') m.mail.sign = {};
    else if (kind === 'mail.short') m.mail.ratios = [];
    else if (kind === 'mail.keep') delete (m.mail.keep || {})[arg];
    else if (kind === 'mail.sender') delete m.mail.senders[arg];
    else if (kind === 'money.cat') delete m.money.cats[arg];
    else if (kind === 'cal.reject') delete m.cal.reject[arg];
    else if (kind === 'uni.grade') m.uni.grades = [];
  }
  /* Lo que se manda a la nube con cada encargo: frases claras que el agente debe seguir */
  const forAgent = (s, agent) => rules(s).filter(r => r.on && (r.agent === agent || (agent === 'task' || agent === 'notes') && r.agent === 'uni' || agent === 'clean' && r.agent === 'mail')).map(r => r.text);
  const cap = k => k.replace(/\b\w/g, c => c.toUpperCase());

  G.Learn = { MIN, AGENTS, init, norm, merchantKey, titleKey, greetOf, signOf, draftSent, notImportant, keepSender, muted, prefersShort, styleDraft, triage,
    catFor, teachCat, detected, skipDetected, cleanDetected, realGrade, gradeBias, adjustGrade, addRule, rules, forget, forAgent };
})(typeof window !== 'undefined' ? window : globalThis);
