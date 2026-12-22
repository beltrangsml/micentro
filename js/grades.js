/* MiCentro · cálculo de medias. Puro: sin navegador, se prueba en Node.
   g    = lo que llega de Canvas y de la guía docente { parts, items }
   edit = lo que cambias tú { parts, map, real, sim, target }   (la nube nunca lo pisa)
   Dentro de un apartado las pruebas pesan según sus puntos en Canvas (lo mismo que hace Canvas); si no los hay, a partes iguales. */
(function (G) {
  'use strict';
  const num = v => typeof v === 'number' && isFinite(v);
  const parse = t => { const n = parseFloat(String(t == null ? '' : t).trim().replace(',', '.')); return isFinite(n) ? n : NaN; };
  const show = (n, d = 1) => { if (!num(n)) return '–'; const p = Math.pow(10, d); return String(Math.round((n + 1e-9) * p) / p).replace('.', ','); };
  /* lo que hace falta se redondea hacia arriba: con un 6,21 necesario, un 6,2 no llega */
  const up = n => Math.ceil(n * 10 - 1e-6) / 10;

  function build(g, edit = {}) {
    const map = edit.map || {}, real = edit.real || {}, sim = edit.sim || {};
    const items = (g.items || []).map(i => Object.assign({}, i, { name: /^roll call attendance$/i.test(i.name || '') ? 'Asistencia' : i.name, part: i.id in map ? map[i.id] : i.part || '' }));
    const src = edit.parts || g.parts || [], ids = new Set(src.map(p => p.id));
    const parts = src.map(p => {
      const its = items.filter(i => i.part === p.id), left = Math.max(0, (p.count || 0) - its.length) + ((edit.extra || {})[p.id] || 0);
      const byPts = its.length > 0 && its.every(i => i.points > 0), mean = byPts ? its.reduce((a, i) => a + i.points, 0) / its.length : 1;
      const lv = its.map(i => ({ id: i.id, name: i.name, item: i, n: byPts ? i.points : 1, canvas: num(i.grade) ? i.grade : null }));
      if (!its.length) lv.push({ id: 'p:' + p.id, name: p.name, n: 1, canvas: null, only: true });
      else if (left) lv.push({ id: 'r:' + p.id, name: left === 1 ? 'La que falta' : `Las ${left} que faltan`, n: left * mean, canvas: null, rest: true });
      const tot = lv.reduce((a, l) => a + l.n, 0);
      lv.forEach(l => {
        l.w = (p.weight || 0) * l.n / tot;
        l.real = num(real[l.id]) ? real[l.id] : l.canvas;
        l.mine = num(real[l.id]);
        l.sim = num(sim[l.id]) ? sim[l.id] : null;
        l.val = l.sim !== null ? l.sim : l.real;
      });
      return Object.assign({}, p, { weight: p.weight || 0, leaves: lv });
    });
    return { parts, total: parts.reduce((a, p) => a + p.weight, 0), loose: items.filter(i => !ids.has(i.part)), simmed: parts.some(p => p.leaves.some(l => l.sim !== null)) };
  }

  function sum(leaves, k) {
    const on = leaves.filter(l => num(l[k])), w = on.reduce((a, l) => a + l.w, 0);
    return { w, pts: on.reduce((a, l) => a + l.w * l[k], 0), pend: leaves.reduce((a, l) => a + l.w, 0) - w };
  }

  /* k = 'real' (lo que hay) o 'val' (con lo que has movido en el simulador) */
  function stats(b, k = 'val') {
    const all = b.parts.reduce((a, p) => a.concat(p.leaves), []), s = sum(all, k), W = b.total || 1, eps = 1e-6;
    const fails = [], mins = [];
    b.parts.filter(p => num(p.min) && p.min > 0 && p.weight > 0).forEach(p => {
      const q = sum(p.leaves, k);
      if (q.pend < eps) { if (q.pts / q.w < p.min - eps) fails.push({ id: p.id, name: p.name, min: p.min, got: q.pts / q.w }); }
      else { const n = (p.min * p.weight - q.pts) / q.pend; if (n > 10 + eps) fails.push({ id: p.id, name: p.name, min: p.min, got: null }); else if (n > eps) mins.push({ id: p.id, name: p.name, min: p.min, need: up(n) }); }
    });
    return { avg: s.w > eps ? s.pts / s.w : null, done: s.w / W * 100, pend: s.pend < eps ? 0 : s.pend / W * 100, sure: s.pts / W, max: (s.pts + s.pend * 10) / W, fails, mins };
  }

  /* qué nota media hace falta en lo que queda para acabar con `target` */
  function need(b, target, k = 'val') {
    const st = stats(b, k), left = b.parts.reduce((a, p) => a.concat(p.leaves.filter(l => !num(l[k]) && l.w > 0).map(l => ({ id: l.id, name: l.only || l.rest ? p.name : l.name }))), []);
    const one = left.length === 1 ? left[0].name : '', mn = st.mins.slice().sort((a, b) => b.need - a.need)[0];
    if (st.fails.length) return { state: 'fail', left, one, name: st.fails[0].name };   // la media ya no salva un mínimo suspendido
    if (!st.pend) return { state: st.avg !== null && st.avg >= target - 1e-6 ? 'got' : 'closed', left, one };
    const n = (target - st.sure) / (st.pend / 100);
    if (mn && (n <= 1e-6 || (one && mn.need > up(n) && n <= 10))) return { state: 'min', need: mn.need, name: mn.name, left, one };
    if (n <= 1e-6) return { state: 'sure', left, one, need: 0 };
    if (n > 10 + 1e-6) return { state: 'no', left, one, max: st.max };
    return { state: 'need', need: up(n), left, one };
  }

  /* media de lo evaluado hasta ahora en todas: cuenta más la que tiene más nota puesta (y más créditos, si se saben todos) */
  function overall(list, k = 'val') {
    const on = list.map(x => ({ ects: x.ects, avg: stats(x.b, k).avg, done: stats(x.b, k).done })).filter(x => x.avg !== null);
    if (!on.length) return null;
    const byEcts = on.every(x => x.ects > 0), w = x => (byEcts ? x.ects : 1) * x.done;
    return { avg: on.reduce((a, x) => a + x.avg * w(x), 0) / on.reduce((a, x) => a + w(x), 0), n: on.length, byEcts };
  }

  /* llegan notas nuevas: sustituye cada asignatura sin perder nada si Canvas falla, y avisa de lo recién calificado */
  function mergeGrades(old, next) {
    const prev = new Map((old || []).map(x => [x.id, x])), news = [];
    const out = next.map(n => {
      const o = prev.get(n.id); if (!o) return n;
      prev.delete(n.id);
      const was = new Map((o.items || []).map(i => [i.id, i]));
      (n.items || []).forEach(i => { if (num(i.grade) && !(was.get(i.id) && was.get(i.id).grade === i.grade)) news.push({ course: n.id, id: i.id, name: i.name, grade: i.grade }); });
      return Object.assign({}, n, !(n.items || []).length && (o.items || []).length ? { items: o.items } : {}, !(n.parts || []).length && (o.parts || []).length ? { parts: o.parts, from: o.from, source: o.source, quote: o.quote, note: o.note } : {});
    });
    return { grades: out.concat([...prev.values()]), news };
  }

  G.Grades = { build, stats, need, overall, mergeGrades, parse, show, up };
})(typeof window !== 'undefined' ? window : globalThis);
