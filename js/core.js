/* MiCentro · núcleo: formato, fechas, dinero y lenguaje natural.
   Sin dependencias del navegador para poder probarlo con Node. */
(function (G) {
  'use strict';
  const DAY = 86400000;
  const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  const MES3 = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
  const DIAS = ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
  const DIA3 = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];

  /* ---------- dinero ---------- */
  function money(n, opts = {}) {
    const { sign = false, cents = true } = opts;
    const neg = n < 0, abs = Math.abs(n);
    let [ent, dec] = (cents ? abs.toFixed(2) : Math.round(abs).toString()).split('.');
    ent = ent.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    const s = (dec ? ent + ',' + dec : ent) + ' €';
    return (neg ? '−' : sign && n > 0 ? '+' : '') + s;
  }
  function parseMoney(str) {
    if (typeof str === 'number') return str;
    const t = String(str || '').replace(/[€\s]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.');
    const n = parseFloat(t);
    return isFinite(n) ? Math.round(n * 100) / 100 : NaN;
  }

  /* ---------- fechas ---------- */
  const startOfDay = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  const daysBetween = (a, b) => Math.round((startOfDay(b) - startOfDay(a)) / DAY);
  const pad = n => String(n).padStart(2, '0');
  const hhmm = d => { d = new Date(d); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  const dayMonth = d => { d = new Date(d); return d.getDate() + ' ' + MES3[d.getMonth()]; };
  const longDate = d => { d = new Date(d); return DIAS[d.getDay()] + ', ' + d.getDate() + ' de ' + MESES[d.getMonth()]; };
  function relDay(d, now = new Date()) {
    const n = daysBetween(now, d);
    if (n === 0) return 'Hoy';
    if (n === 1) return 'Mañana';
    if (n === -1) return 'Ayer';
    if (n > 1 && n < 7) return DIA3[new Date(d).getDay()] + ' ' + new Date(d).getDate();
    return dayMonth(d);
  }
  function dueLabel(d, now = new Date()) {
    const n = daysBetween(now, d), t = hhmm(d);
    const base = relDay(d, now);
    return (n <= 1 && n >= 0) ? base + ' · ' + t : base;
  }
  function urgency(d, now = new Date()) {
    const n = daysBetween(now, d);
    return n < 0 ? 'late' : n <= 1 ? 'r' : n <= 3 ? 'a' : '';
  }
  /* Siguiente cobro de una suscripción que se paga el día `day` de cada mes */
  function nextCharge(day, now = new Date()) {
    const t = startOfDay(now);
    const make = (y, m) => { const last = new Date(y, m + 1, 0).getDate(); return new Date(y, m, Math.min(day, last)); };
    let c = make(t.getFullYear(), t.getMonth());
    if (c < t) c = make(t.getFullYear(), t.getMonth() + 1);
    return c;
  }

  /* ---------- finanzas ---------- */
  function owedTotal(student) {
    return student.classes.filter(c => !c.paid).reduce((s, c) => s + c.hours * student.rate, 0);
  }
  /* Previsión a final de mes: saldo + cobros pendientes que esperas este mes − gastos futuros y suscripciones que caen este mes */
  function monthForecast(money, now = new Date()) {
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59);
    const t = startOfDay(now);
    const inMonth = d => { d = new Date(d); return d >= t && d <= end; };
    const subs = money.subs.filter(s => inMonth(nextCharge(s.day, now))).reduce((a, s) => a + s.amount, 0);
    const fut = money.future.filter(f => !f.done && inMonth(f.date)).reduce((a, f) => a + f.amount, 0);
    const owed = money.owed.reduce((a, s) => a + owedTotal(s), 0);
    return { end: money.balance - subs - fut, withOwed: money.balance - subs - fut + owed, subs, fut, owed };
  }

  /* saldo previsto día a día hasta fin de mes: hoy, mañana… descontando cada cobro el día que toca */
  function forecastDays(money, now = new Date()) {
    const last = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate(), out = [money.balance], t = startOfDay(now);
    let b = money.balance; const hoy = d => daysBetween(t, d) === 0;
    b -= money.subs.filter(s => hoy(nextCharge(s.day, now))).reduce((a, s) => a + s.amount, 0) + money.future.filter(f => !f.done && hoy(f.date)).reduce((a, f) => a + f.amount, 0);
    for (let d = now.getDate() + 1; d <= last; d++) {
      const day = new Date(now.getFullYear(), now.getMonth(), d), on = x => daysBetween(day, x) === 0;
      b -= money.subs.filter(s => on(nextCharge(s.day, now))).reduce((a, s) => a + s.amount, 0) + money.future.filter(f => !f.done && on(f.date)).reduce((a, f) => a + f.amount, 0);
      out.push(Math.round(b * 100) / 100);
    }
    return out;
  }

  /* ---------- lenguaje natural: "apunta que el examen de marketing es el 18 a las 9" ---------- */
  const NUM = { una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12 };
  const strip = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const TYPES = [
    ['exam', /\b(examen|parcial|final|prueba)\b/, 'Examen'],
    ['deadline', /\b(entrega|entregar|trabajo|practica|tarea)\b/, 'Entrega'],
    ['talk', /\b(presentacion|exposicion|defensa)\b/, 'Presentación'],
    ['class', /\b(clase|tutoria|seminario|laboratorio)\b/, 'Clase'],
  ];
  function parseEvent(text, now = new Date()) {
    const raw = String(text || '').trim();
    let s = strip(raw).replace(/[¿?¡!.,;]+(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim();
    s = s.replace(/^(oye |vale |porfa |por favor )*(apunta(me)?|anota(me)?|añade|anade|pon(me)?|recuerdame|recuérdame|guarda)( que| un| una| el| la)?\s*/, '');
    const orig = {}; raw.split(/[\s,.;:¿?¡!]+/).forEach(w => { if (w) orig[strip(w)] = w; });
    const restore = w => { const o = orig[w]; return o ? o : w; };
    const ev = { title: '', type: 'personal', date: null, time: null, place: null, ok: false };

    // tipo
    for (const [type, re] of TYPES) if (re.test(s)) { ev.type = type; break; }

    // lugar: "en el aula 1.05", "en la biblioteca"
    const pm = raw.match(/\ben (?:el |la )?((?:aula|sala|clase|despacho|edificio|biblioteca|laboratorio)\s*[\w.\-]*)/i);
    if (pm) ev.place = cap(pm[1].trim());

    // hora
    let h = null, mi = 0;
    let m = s.match(/\ba las? (\d{1,2})(?:[:.h](\d{2}))?(?:\s*(?:h|horas))?(?: y (media|cuarto))?(?: de la (manana|tarde|noche))?/);
    if (!m) m = s.match(/\b(\d{1,2})[:.](\d{2})\b/);
    let mw = !m && s.match(/\ba las? (una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce)(?: y (media|cuarto))?(?: de la (manana|tarde|noche))?/);
    if (m) {
      h = +m[1]; mi = m[2] && /^\d+$/.test(m[2]) ? +m[2] : 0;
      const frac = m[3] || (m[2] && !/^\d+$/.test(m[2]) ? m[2] : null);
      if (frac === 'media') mi = 30; if (frac === 'cuarto') mi = 15;
      const part = m[4];
      if ((part === 'tarde' || part === 'noche') && h < 12) h += 12;
    } else if (mw) {
      h = NUM[mw[1]]; if (mw[2] === 'media') mi = 30; if (mw[2] === 'cuarto') mi = 15;
      if ((mw[3] === 'tarde' || mw[3] === 'noche') && h < 12) h += 12;
    }
    if (h !== null && h <= 23) ev.time = pad(h) + ':' + pad(mi);

    // fecha
    const t = startOfDay(now);
    let date = null;
    if (/\bpasado manana\b/.test(s)) date = new Date(+t + 2 * DAY);
    else if (/\bmanana\b/.test(s.replace(/de la manana/g, ''))) date = new Date(+t + DAY);
    else if (/\bhoy\b/.test(s)) date = new Date(t);
    if (!date) {
      const md = s.match(/\b(?:el )?(\d{1,2}) de (enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)(?: de (\d{4}))?/);
      if (md) {
        const mo = md[2] === 'setiembre' ? 8 : MESES.indexOf(md[2]);
        let y = md[3] ? +md[3] : t.getFullYear();
        date = new Date(y, mo, +md[1]);
        if (!md[3] && date < t) date = new Date(y + 1, mo, +md[1]);
      }
    }
    if (!date) {
      const nd = s.match(/\b(?:el|dia) (\d{1,2})\b(?! ?[:.]\d)/);
      if (nd && +nd[1] >= 1 && +nd[1] <= 31) {
        date = new Date(t.getFullYear(), t.getMonth(), +nd[1]);
        if (date < t) date = new Date(t.getFullYear(), t.getMonth() + 1, +nd[1]);
      }
    }
    if (!date) {
      const wd = s.match(/\b(?:el |este |el proximo |proximo )?(lunes|martes|miercoles|jueves|viernes|sabado|domingo)\b/);
      if (wd) {
        const idx = ['domingo','lunes','martes','miercoles','jueves','viernes','sabado'].indexOf(wd[1]);
        let diff = (idx - t.getDay() + 7) % 7; if (diff === 0) diff = 7;
        date = new Date(+t + diff * DAY);
      }
    }
    if (!date) { const en = s.match(/\ben (\d{1,2}|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez) (dias|semanas)\b/);
      if (en) { const k = NUM[en[1]] || +en[1]; date = new Date(+t + k * (en[2] === 'semanas' ? 7 : 1) * DAY); } }
    if (date) { const [hh, mm] = (ev.time || '09:00').split(':'); date.setHours(+hh, +mm, 0, 0); ev.date = date.toISOString(); }

    // título: "examen de marketing" / "cena con laura"
    const typeWord = TYPES.find(x => x[0] === ev.type);
    let title = '';
    const tm = s.match(/\b(?:el |la |un |una |mi )?(examen|parcial|final|entrega|presentacion|exposicion|clase|tutoria|seminario|laboratorio|practica|trabajo)( (?:de|del|sobre) [a-z0-9ñ ]+?)?(?= es | sera | el \d| el (?:lunes|martes|miercoles|jueves|viernes|sabado|domingo)| a las? | manana| pasado| hoy| en | para |$)/);
    if (tm) {
      const subj = (tm[2] || '').replace(/^ (de|del|sobre) /, '').trim();
      title = (typeWord ? typeWord[2] : cap(tm[1])) + (subj ? ' de ' + subj.split(' ').map(w => cap(restore(w))).join(' ') : '');
    } else {
      title = s.replace(/\b(es |sera )?(el |este |el proximo )?(\d{1,2} de \w+|\d{1,2}|lunes|martes|miercoles|jueves|viernes|sabado|domingo|pasado manana|manana|hoy)\b.*$/, '')
               .replace(/\ba las?.*$/, '').replace(/\ben (el |la )?(aula|sala).*$/, '').trim();
      title = cap(title.split(' ').map(restore).join(' ') || 'Evento');
    }
    ev.title = title;
    ev.ok = !!ev.date;
    return ev;
  }

  /* ---------- búsqueda de importes en voz: "me deben 30 euros de lucia" (futuro) ---------- */

  /* "Estrategias De Internacionalización(Ir1 Inglés)" -> "Estrategias de Internacionalización" */
  function tidy(name) {
    let s = String(name || '').replace(/\s*\([^()]*\)\s*$/, '').replace(/\s+/g, ' ').trim() || String(name || '');
    s = s.replace(/(\S) (De|Del|La|Las|Los|El|En|Y|E|Para|Por|Con|A|Al)(?= )/g, (_, a, w) => a + ' ' + w.toLowerCase());
    s = s.replace(/(\S) (De|Del|La|Las|Los|El|En|Y|E|Para|Por|Con|A|Al)(?= )/g, (_, a, w) => a + ' ' + w.toLowerCase());
    return s.replace(/ (I{1,3}|Iv|Vi{0,3}|i{2,3})$/i, r => r.toUpperCase());
  }
  /* "TEMA 6.- ÉTICA EN LOS NEGOCIOS" -> "Tema 6.- Ética en los negocios" */
  function calm(t) {
    t = String(t || '').trim(); const L = t.replace(/[^A-Za-zÀ-ÿ]/g, ''), up = L.replace(/[^A-ZÀ-Þ]/g, '').length;
    if (L.length < 9 || up / L.length < .8) return t;
    return t.toLowerCase().replace(/(^[^a-zà-ÿ]*|[.:?!]\s*[-–]?\s*[¿¡]?)([a-zà-ÿ])/g, (_, a, b) => a + b.toUpperCase()).replace(/\b(ii|iii|iv|vi|vii|viii|ix|xx|xxi)\b/g, r => r.toUpperCase());
  }
  /* cambio de día y de mes en el dinero: histórico diario y límites a cero cada mes */
  function rollMoney(m, now = new Date()) {
    const ym = d => { d = new Date(d); return d.getFullYear() + '-' + pad(d.getMonth() + 1); }, cur = ym(now), day = cur + '-' + pad(now.getDate());
    let ch = false;
    if (!m.month) { m.month = cur; ch = true; }
    else if (m.month !== cur) {
      const mv = m.movements.filter(x => ym(x.date) === cur), sum = f => Math.round(mv.filter(f).reduce((a, x) => a + Math.abs(x.amount), 0) * 100) / 100;
      m.budgets.forEach(b => (b.spent = sum(x => x.amount < 0 && x.cat === b.id)));
      m.spent = sum(x => x.amount < 0); m.income = sum(x => x.amount > 0); m.month = cur; ch = true;
    }
    if (m.updated) {
      const h = m.history || (m.history = []);
      if (m.histDay !== day) {
        const gap = m.histDay ? Math.min(29, Math.max(1, daysBetween(m.histDay + 'T12:00:00', now))) : 1, last = h.length ? h[h.length - 1] : m.balance;
        if (m.histDay || !h.length) { for (let i = 1; i < gap; i++) h.push(last); h.push(m.balance); }
        m.history = h.slice(-30); m.histDay = day; ch = true;
      } else if (h[h.length - 1] !== m.balance) { h[h.length - 1] = m.balance; ch = true; }
    }
    return ch;
  }

  G.Core = { VERSION: '23.1', forecastDays, calm, tidy, rollMoney, money, parseMoney, startOfDay, daysBetween, hhmm, dayMonth, longDate, relDay, dueLabel, urgency, nextCharge,
    owedTotal, monthForecast, parseEvent, MESES, MES3, DIAS, DIA3, DAY, pad, cap };
})(typeof window !== 'undefined' ? window : globalThis);
