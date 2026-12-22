/* MiCentro · limpieza de correo (pura, se prueba en Node).
   La nube propone; aquí se guarda qué has marcado, qué se ha mandado a la papelera y cómo deshacerlo. */
(function (G) {
  'use strict';
  const NAMES = { promo: 'Publicidad', social: 'Social', avisos: 'Notificaciones', info: 'Informativos', pedido: 'Lo que me has pedido' };
  const ORDER = ['pedido', 'promo', 'social', 'avisos', 'info'];
  const MAX = 100;
  const okId = x => /^[\w-]{6,}$/.test(x);
  /* deja la propuesta limpia: ids válidos y sin repetir, y nada vacío */
  function norm(c) {
    if (!c || !Array.isArray(c.groups)) return null;
    const seen = new Set(), by = new Map();
    c.groups.forEach(g => {
      const key = NAMES[g.key] ? g.key : 'pedido';
      (g.items || []).forEach(i => {
        const ids = (i.ids || []).map(String).filter(x => okId(x) && !seen.has(x) && seen.add(x));
        if (!ids.length) return;
        if (!by.has(key)) by.set(key, []);
        by.get(key).push({ k: ids[0], from: String(i.from || i.email || 'Sin nombre'), email: String(i.email || ''), subject: String(i.subject || ''), ids, ojo: i.ojo ? String(i.ojo) : '', off: !!(i.off || i.ojo) });
      });
    });
    return { at: c.at || new Date().toISOString(), more: !!c.more, kept: +c.kept || 0, groups: ORDER.filter(k => by.has(k)).map(k => ({ key: k, items: by.get(k) })) };
  }
  const items = c => (c && c.groups || []).flatMap(g => g.items);
  const count = c => items(c).reduce((a, i) => a + i.ids.length, 0);
  const picked = c => items(c).filter(i => !i.off).flatMap(i => i.ids).slice(0, MAX);
  function toggle(c, k) { const i = items(c).find(x => x.k === k); if (i) i.off = !i.off; }
  function toggleGroup(c, key) { const g = c && c.groups.find(x => x.key === key); if (!g) return; const on = g.items.some(i => !i.off); g.items.forEach(i => (i.off = on)); }

  const tid = x => x.threadId || x.id;
  /* quita de la vista lo que se manda a la papelera y lo guarda por si falla o lo deshaces */
  function take(s, ids, job) {
    const has = new Set(ids), back = { groups: [], urgent: [], fyi: [] };
    if (s.clean) {
      s.clean.groups = s.clean.groups.map(g => {
        const out = [], left = [];
        g.items.forEach(i => { const go = i.ids.filter(x => has.has(x)), stay = i.ids.filter(x => !has.has(x)); if (go.length) out.push(Object.assign({}, i, { ids: go, k: go[0] })); if (stay.length) left.push(Object.assign({}, i, { ids: stay, k: stay[0] })); });
        if (out.length) back.groups.push({ key: g.key, items: out });
        return { key: g.key, items: left };
      }).filter(g => g.items.length);
    }
    ['urgent', 'fyi'].forEach(k => { const L = s.mail[k] || []; back[k] = L.filter(x => has.has(tid(x))); s.mail[k] = L.filter(x => !has.has(tid(x))); });
    const e = { id: job || '', ids: ids.slice(), n: ids.length, at: new Date().toISOString(), state: job ? 'wait' : 'ok', back };
    s.trash = [e].concat(s.trash || []).slice(0, 6);
    return e;
  }
  function restore(s, e, ids, inbox) {
    const has = new Set(ids), b = e.back || {};
    ['urgent', 'fyi'].forEach(k => { const have = new Set((s.mail[k] || []).map(tid)); s.mail[k] = (b[k] || []).filter(x => has.has(tid(x)) && !have.has(tid(x))).concat(s.mail[k] || []); });
    if (!inbox) return;  // al deshacer no se vuelve a proponer borrarlos
    const back = (b.groups || []).map(g => ({ key: g.key, items: g.items.map(i => Object.assign({}, i, { ids: i.ids.filter(x => has.has(x)) })) }));
    s.clean = norm({ at: s.clean && s.clean.at, more: s.clean && s.clean.more, kept: s.clean && s.clean.kept, groups: back.concat(s.clean ? s.clean.groups : []) });
  }
  /* llega el resultado real de Gmail */
  function result(s, job, res) {
    const e = (s.trash || []).find(x => x.id === job || x.undo === job); if (!e) return null;
    const p = (res && res.patch) || {}, ok = !!(res && res.ok !== false);
    if (e.undo === job) {
      const bad = new Set(ok ? p.failed || [] : e.ids), good = e.ids.filter(x => !bad.has(x));
      delete e.undo;
      if (good.length) { restore(s, e, good, false); e.ids = e.ids.filter(x => bad.has(x)); e.n = e.ids.length || good.length; e.state = e.ids.length ? 'ok' : 'back'; } else e.state = 'ok';
      return e;
    }
    const bad = ok ? (p.trashed ? e.ids.filter(x => !p.trashed.includes(x)) : p.failed || []) : e.ids.slice();
    if (bad.length) { restore(s, e, bad, true); e.ids = e.ids.filter(x => !bad.includes(x)); }
    e.failed = bad.length; e.n = e.ids.length; e.state = e.ids.length ? 'ok' : 'fail';
    if (!res) e.unsure = true;
    return e;
  }
  /* direcciones: una o varias separadas por comas */
  function addresses(t) {
    const list = String(t || '').split(/[,;\n]+/).map(x => { const m = x.match(/<([^>]+)>/); return (m ? m[1] : x).trim(); }).filter(Boolean);
    return { list, bad: list.filter(x => !/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>".]{2,}$/.test(x)) };
  }
  G.Clean = { NAMES, MAX, norm, items, count, picked, toggle, toggleGroup, take, result, addresses, tid };
})(typeof window !== 'undefined' ? window : globalThis);
