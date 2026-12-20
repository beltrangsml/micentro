// MiCentro · widgets para Scriptable (iPhone). Llama a este script exactamente «MiCentro».
// Modos (Editar widget → Parameter): hoy · agenda · dinero · uni   (vacío = según el tamaño)
// Página recomendada (iPhone 12, una pantalla entera):
//   [ HOY        · mediano ]
//   [ AGENDA · pequeño ][ DINERO · pequeño ]
//   [ UNI        · mediano ]
// Los datos llegan desde MiCentro → Ajustes → «Actualizar widget» y se quedan en el iPhone.

const fm = FileManager.local();
const FILE = fm.joinPath(fm.documentsDirectory(), 'micentro.json');
const qp = (args && args.queryParameters) || {};
if (qp.d) fm.writeString(FILE, qp.d);
const D = fm.fileExists(FILE) ? JSON.parse(fm.readString(FILE)) : null;

const hex = h => new Color(h);
const WHITE = hex('#ffffff'), MU = hex('#a1a1aa'), MU2 = hex('#6e6e76');
const THEME = {
  hoy:    { a: '#8b7bff', g: ['#241d45', '#0d0c14'], icon: 'sparkles', name: 'Hoy' },
  agenda: { a: '#ffb340', g: ['#2e2210', '#0f0d0a'], icon: 'calendar', name: 'Agenda' },
  dinero: { a: '#30d158', g: ['#10291b', '#0a0f0c'], icon: 'eurosign.circle.fill', name: 'Dinero' },
  uni:    { a: '#5ac8fa', g: ['#112536', '#0a0d12'], icon: 'graduationcap.fill', name: 'Universidad' },
};

/* ---------- piezas ---------- */
function T(st, s, size, color = WHITE, w = 'semibold', lines = 1) {
  const t = st.addText(String(s == null ? '' : s));
  t.font = w === 'bold' ? Font.boldRoundedSystemFont(size) : w === 'heavy' ? Font.heavyRoundedSystemFont(size)
    : w === 'regular' ? Font.systemFont(size) : w === 'medium' ? Font.mediumSystemFont(size) : Font.semiboldSystemFont(size);
  t.textColor = color; t.lineLimit = lines; t.minimumScaleFactor = 0.7;
  return t;
}
function Sym(st, name, color, size = 12) { const i = st.addImage(SFSymbol.named(name).image); i.imageSize = new Size(size, size); i.tintColor = color; return i; }
function H(st) { const s = st.addStack(); s.layoutHorizontally(); s.centerAlignContent(); return s; }
function Vt(st) { const s = st.addStack(); s.layoutVertically(); return s; }
function bar(color, w = 3, h = 26) {
  const c = new DrawContext(); c.size = new Size(w, h); c.opaque = false; c.respectScreenScale = true;
  const p = new Path(); p.addRoundedRect(new Rect(0, 0, w, h), w / 2, w / 2); c.addPath(p); c.setFillColor(hex(color)); c.fillPath();
  return c.getImage();
}
function progress(pct, color, w = 120, h = 6) {
  const c = new DrawContext(); c.size = new Size(w, h); c.opaque = false; c.respectScreenScale = true;
  const bg = new Path(); bg.addRoundedRect(new Rect(0, 0, w, h), h / 2, h / 2); c.addPath(bg); c.setFillColor(new Color('#ffffff', 0.12)); c.fillPath();
  const fw = Math.max(h, Math.min(1, pct / 100) * w);
  const fg = new Path(); fg.addRoundedRect(new Rect(0, 0, fw, h), h / 2, h / 2); c.addPath(fg); c.setFillColor(hex(color)); c.fillPath();
  return c.getImage();
}
function ring(pct, color, size = 64, lw = 7) {
  const c = new DrawContext(); c.size = new Size(size, size); c.opaque = false; c.respectScreenScale = true;
  const r = (size - lw) / 2, cx = size / 2, cy = size / 2;
  const arc = (from, to) => { const p = new Path(); const n = 90; for (let i = 0; i <= n; i++) { const a = from + (to - from) * i / n - Math.PI / 2; const pt = new Point(cx + r * Math.cos(a), cy + r * Math.sin(a)); i ? p.addLine(pt) : p.move(pt); } return p; };
  c.setLineWidth(lw); c.setStrokeColor(new Color(color, 0.2)); c.addPath(arc(0, 2 * Math.PI)); c.strokePath();
  if (pct > 0) { c.setStrokeColor(hex(color)); c.addPath(arc(0, 2 * Math.PI * Math.min(1, pct / 100))); c.strokePath(); }
  return c.getImage();
}
function ago(iso) {
  const m = Math.round((Date.now() - new Date(iso)) / 60000);
  return m < 1 ? 'ahora' : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : `hace ${Math.round(m / 1440)} d`;
}
function shell(mode) {
  const th = THEME[mode], w = new ListWidget();
  const g = new LinearGradient(); g.colors = th.g.map(hex); g.locations = [0, 1]; g.startPoint = new Point(0, 0); g.endPoint = new Point(1, 1);
  w.backgroundGradient = g; w.setPadding(14, 15, 13, 15);
  w.refreshAfterDate = new Date(Date.now() + 30 * 60000);
  return { w, th };
}
function header(w, th, right) {
  const h = H(w); Sym(h, th.icon, hex(th.a), 13); h.addSpacer(5); T(h, th.name.toUpperCase(), 11, hex(th.a), 'bold'); h.addSpacer();
  if (right) T(h, right, 10.5, MU2, 'medium');
  return h;
}
function footer(w) { if (D && D.demo) { w.addSpacer(2); T(w, 'Demostración', 8.5, MU2, 'regular'); } }
function empty(mode) {
  const { w, th } = shell(mode); header(w, th); w.addSpacer();
  T(w, 'Abre MiCentro', 14, WHITE, 'bold'); T(w, 'Ajustes → Actualizar widget', 11, MU, 'regular', 2); w.addSpacer();
  return w;
}

/* ---------- HOY (mediano) ---------- */
function hoy(size) {
  const { w, th } = shell('hoy');
  header(w, th, ago(D.at)); w.addSpacer(8);
  const body = H(w); body.topAlignContent();
  const L = Vt(body); L.size = new Size(size === 'small' ? 0 : 150, 0);
  const e = D.ev[0];
  if (e) {
    T(L, e.w, 26, hex(e.c), 'heavy');
    T(L, e.t, 13.5, WHITE, 'semibold', 2);
    L.addSpacer(3);
    T(L, D.today > 1 ? `y ${D.today - 1} más hoy` : D.ev[1] ? `Luego: ${D.ev[1].t}` : 'Nada más hoy', 11, MU, 'regular');
  } else { T(L, 'Día libre', 22, WHITE, 'heavy'); T(L, 'Sin eventos próximos', 11.5, MU, 'regular'); }
  if (size === 'small') { w.addSpacer(); footer(w); return w; }
  body.addSpacer(14);
  const R = Vt(body);
  const stat = (sym, color, big, small) => { const r = H(R); Sym(r, sym, hex(color), 14); r.addSpacer(7); const c = Vt(r); T(c, big, 13.5, WHITE, 'bold'); T(c, small, 10, MU, 'regular'); R.addSpacer(7); };
  stat('envelope.fill', '#ff6b57', D.mail ? `${D.mail} correo${D.mail > 1 ? 's' : ''}` : 'Bandeja al día', D.mail ? 'por responder' : 'nada urgente');
  if (D.task) stat('doc.text.fill', '#8b7bff', D.task.d, D.task.t);
  if (D.owed) stat('person.2.fill', '#30d158', D.owed, 'te deben de clases');
  else if (D.exam) stat('flag.fill', '#ff453a', `${D.exam.n} días`, 'examen de ' + D.exam.t);
  w.addSpacer(); footer(w);
  return w;
}

/* ---------- AGENDA (pequeño · también mediano/grande) ---------- */
function agenda(size) {
  const { w, th } = shell('agenda');
  header(w, th, D.today ? `${D.today} hoy` : ago(D.at)); w.addSpacer(9);
  const n = size === 'large' ? 5 : size === 'medium' ? 3 : 3;
  if (!D.ev.length) { w.addSpacer(); T(w, 'Día libre', 18, WHITE, 'heavy'); T(w, 'Sin eventos próximos', 11, MU, 'regular'); w.addSpacer(); return w; }
  D.ev.slice(0, n).forEach((e, i) => {
    const r = H(w); const b = r.addImage(bar(e.c, 3, size === 'small' ? 28 : 30)); b.imageSize = new Size(3, size === 'small' ? 28 : 30);
    r.addSpacer(8); const c = Vt(r);
    T(c, e.t, size === 'small' ? 12 : 13.5, WHITE, 'semibold'); T(c, e.w, 10.5, i === 0 ? hex(e.c) : MU, i === 0 ? 'semibold' : 'regular');
    if (i < n - 1) w.addSpacer(size === 'small' ? 6 : 8);
  });
  w.addSpacer(); footer(w);
  return w;
}

/* ---------- DINERO (pequeño · también mediano) ---------- */
function dinero(size) {
  const { w, th } = shell('dinero');
  header(w, th); w.addSpacer(6);
  if (D.bal) {
    T(w, 'Disponible', 10.5, MU, 'medium');
    const [eu, ce] = D.bal.split(','); const r = H(w); r.bottomAlignContent();
    T(r, eu, 24, WHITE, 'heavy'); if (ce) T(r, ',' + ce, 13, MU, 'bold');
  } else { T(w, 'Fin de mes', 10.5, MU, 'medium'); T(w, D.end, 22, WHITE, 'heavy'); }
  w.addSpacer(8);
  if (D.budget != null) {
    const col = D.budget > 85 ? '#ffb340' : '#30d158';
    const p = w.addImage(progress(D.budget, col, size === 'small' ? 128 : 300)); p.imageSize = new Size(size === 'small' ? 128 : 300, 6);
    w.addSpacer(4); T(w, `${D.budget} % del presupuesto`, 10, MU, 'regular');
  }
  w.addSpacer();
  if (D.owed) { const r = H(w); Sym(r, 'arrow.down.circle.fill', hex('#30d158'), 11); r.addSpacer(4); T(r, `Te deben ${D.owed}`, 11, hex('#7ff0a0'), 'semibold'); }
  if (D.sub) { const r = H(w); Sym(r, 'repeat', MU, 10); r.addSpacer(4); T(r, `${D.sub.t} · ${D.sub.a} · ${D.sub.w.toLowerCase()}`, 10, MU, 'regular'); }
  footer(w);
  return w;
}

/* ---------- UNI (mediano) ---------- */
function uni(size) {
  const { w, th } = shell('uni');
  header(w, th, D.tasks.length ? `${D.tasks.length} entrega${D.tasks.length > 1 ? 's' : ''}` : ''); w.addSpacer(9);
  const body = H(w); body.topAlignContent();
  const L = Vt(body);
  if (!D.tasks.length) { T(L, 'Sin entregas', 16, WHITE, 'heavy'); T(L, 'Todo al día en Canvas', 11, MU, 'regular'); }
  D.tasks.slice(0, size === 'small' ? 2 : 3).forEach((t, i) => {
    const r = H(L); const b = r.addImage(bar(t.c, 3, 28)); b.imageSize = new Size(3, 28); r.addSpacer(8);
    const c = Vt(r); T(c, t.t, 12.5, WHITE, 'semibold'); T(c, t.s ? `${t.s} · ${t.d}` : t.d, 10, i === 0 ? hex(th.a) : MU, i === 0 ? 'semibold' : 'regular');
    if (i < 2) L.addSpacer(6);
  });
  if (size !== 'small' && (D.exam || D.study != null)) {
    body.addSpacer();
    const R = Vt(body); R.centerAlignContent();
    const ringBox = R.addStack(); ringBox.size = new Size(70, 70);
    ringBox.backgroundImage = ring(D.study || 0, th.a, 70, 7); ringBox.centerAlignContent();
    const inner = Vt(ringBox); inner.centerAlignContent();
    if (D.exam) { T(inner, D.exam.n, 20, WHITE, 'heavy').centerAlignText(); T(inner, 'días', 9, MU, 'medium').centerAlignText(); }
    else { T(inner, `${D.study}%`, 17, WHITE, 'heavy').centerAlignText(); }
    R.addSpacer(5);
    if (D.exam) T(R, D.exam.t, 10, MU, 'medium').centerAlignText();
    if (D.study != null) T(R, `${D.study} % listo`, 10, hex(th.a), 'semibold').centerAlignText();
  }
  w.addSpacer(); footer(w);
  return w;
}

/* ---------- elegir modo ---------- */
const param = String((args && args.widgetParameter) || '').trim().toLowerCase();
const fam = config.widgetFamily || 'medium';
const mode = THEME[param] ? param : fam === 'small' ? 'agenda' : fam === 'large' ? 'agenda' : 'hoy';
const BUILD = { hoy, agenda, dinero, uni };
const build = (m, f) => (D ? BUILD[m](f) : empty(m));

if (config.runsInWidget) {
  Script.setWidget(build(mode, fam));
} else if (qp.d) {
  const a = new Alert(); a.title = 'Widgets actualizados'; a.message = 'Vuelve a MiCentro con el botón de arriba a la izquierda.'; a.addAction('Vale');
  await a.present();
} else {
  // vista previa al abrir el script en Scriptable
  const pick = new Alert(); pick.title = 'Vista previa'; ['hoy', 'agenda', 'dinero', 'uni'].forEach(k => pick.addAction(THEME[k].name)); pick.addCancelAction('Cerrar');
  const i = await pick.present();
  if (i >= 0) { const k = ['hoy', 'agenda', 'dinero', 'uni'][i]; const w = build(k, k === 'agenda' || k === 'dinero' ? 'small' : 'medium'); k === 'agenda' || k === 'dinero' ? await w.presentSmall() : await w.presentMedium(); }
}
Script.complete();
