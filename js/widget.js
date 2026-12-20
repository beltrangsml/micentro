/* MiCentro · resumen para el widget del iPhone (Scriptable).
   La app no puede dibujar widgets: le pasa a Scriptable un resumen pequeño por un enlace
   scriptable:///run/MiCentro?d=...  Todo ocurre dentro del iPhone, nada sale a internet.
   snapshot() es pura: se prueba en Node (tests/widget.test.js). */
(function (G) {
  'use strict';
  const C = () => G.Core;
  const SCRIPT = 'MiCentro';

  function snapshot(s, now = new Date()) {
    const c = C(), m = s.money;
    const future = s.events.filter(e => new Date(e.start) >= now).sort((a, b) => new Date(a.start) - new Date(b.start));
    const color = { exam: '#ff453a', deadline: '#ff453a', talk: '#ffd60a', class: '#5ac8fa', study: '#8b7bff', personal: '#ffb340' };
    const tasks = s.tasks.filter(t => t.status !== 'sent').sort((a, b) => new Date(a.due) - new Date(b.due)), task = tasks[0];
    const subj = id => ((s.subjects || []).find(x => x.id === id) || { name: '', color: '#8b7bff' });
    const st = s.study || { topics: [] }, tp = st.topics || [];
    const study = tp.length ? Math.round((tp.filter(x => x === 'ok').length + tp.filter(x => x === 'weak').length * .4) / tp.length * 100) : null;
    const sub = [...m.subs].sort((a, b) => c.nextCharge(a.day, now) - c.nextCharge(b.day, now))[0];
    const mins = (st.today || []).reduce((a, x) => a + (+((x.sub || '').match(/(\d+) min/) || [0, 0])[1]), 0);
    const exam = future.find(e => e.type === 'exam');
    const owed = m.owed.reduce((a, x) => a + c.owedTotal(x), 0);
    const lim = m.budgets.reduce((a, b) => a + b.limit, 0), used = m.budgets.reduce((a, b) => a + b.spent, 0);
    return {
      v: 1, at: now.toISOString(), demo: !!s.demo,
      bal: m.updated || s.demo ? c.money(m.balance) : null,
      end: c.money(c.monthForecast(m).end, { cents: false }),
      owed: owed ? c.money(owed, { cents: owed % 1 !== 0 }) : null,
      budget: lim ? Math.round(used / lim * 100) : null,
      mail: s.mail.urgent.length,
      task: task ? { t: task.title.slice(0, 40), d: c.dueLabel(task.due, now) } : null,
      exam: exam ? { t: exam.title.replace(/^Examen (de )?/, '').slice(0, 24), n: c.daysBetween(c.startOfDay(now), exam.start) } : null,
      tasks: tasks.slice(0, 3).map(x => ({ t: x.title.slice(0, 34), s: subj(x.subject).name, c: subj(x.subject).color, d: c.dueLabel(x.due, now), r: x.status === 'review' })),
      study, studyMin: mins || null,
      sub: sub ? { t: sub.name, a: c.money(sub.amount), w: c.relDay(c.nextCharge(sub.day, now), now) } : null,
      today: future.filter(e => c.daysBetween(now, e.start) === 0).length,
      ev: future.slice(0, 5).map(e => ({ t: e.title.slice(0, 34), w: c.daysBetween(c.startOfDay(now), e.start) === 0 ? c.hhmm(e.start) : c.relDay(e.start, now).slice(0, 9), c: color[e.type] || '#ffb340' })),
    };
  }
  const link = (s, now) => `scriptable:///run/${SCRIPT}?d=${encodeURIComponent(JSON.stringify(snapshot(s, now)))}`;

  G.WidgetData = { snapshot, link, SCRIPT };
})(typeof window !== 'undefined' ? window : globalThis);
