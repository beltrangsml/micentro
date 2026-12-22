/* MiCentro · nube.
   Buzón privado en GitHub (repo micentro-datos) + tarea en la nube de Claude Code.
   - Encargo: la app abre un issue «micentro: <agente>» con {id, agent, payload, memory}.
     Eso dispara la tarea de Claude, que lee Gmail, Calendar y Canvas y deja respuestas/<id>.json.
   - La app mira en segundo plano hasta que llega la respuesta y la fusiona con sus datos.
   - El token de GitHub (solo de ese repo) vive en este iPhone; nunca en el código.
   merge() es pura y se prueba en Node. */
(function (G) {
  'use strict';
  const API = 'https://api.github.com';
  const AGENT = { mail: 'correo', uni: 'uni', money: 'dinero', cal: 'agenda', task: 'tarea', notes: 'apuntes', file: 'archivo', grades: 'notas', clean: 'limpiar' };
  const PRO = ['tarea', 'apuntes'];   // los hace la tarea en la nube con Opus
  const S = () => G.Store.s;

  /* ---------- fusión de resultados (pura) ---------- */
  function merge(s, patch, L) {
    if (!patch) return s;
    const byId = a => new Map((a || []).map(x => [x.id, x]));
    if (patch.mail) s.mail = Object.assign({ unread: 0, urgent: [], fyi: [], ignorable: 0 }, patch.mail);
    if (patch.clean && G.Clean) s.clean = G.Clean.norm(patch.clean);
    if (patch.subjects) s.subjects = patch.subjects;
    if (patch.messages) s.messages = patch.messages;
    if (patch.events) {
      const srcs = new Set(patch.events.map(e => e.source || 'cloud'));
      s.events = s.events.filter(e => !srcs.has(e.source)).concat(patch.events);
    }
    if (patch.tasks) {
      const old = byId(s.tasks), full = !patch.tasks.length || patch.tasks.some(t => t.title);  // lista completa (uni) o cambio puntual (tarea)
      const next = patch.tasks.map(t => { const o = old.get(t.id) || {}; return Object.assign({}, o, t, { status: t.status === 'review' || !o.status ? t.status || 'todo' : o.status, result: t.result || o.result }); });
      /* lo que ya no sale en Canvas como pendiente está entregado: si lo hizo la IA se guarda en Entregadas */
      s.tasks = full ? next.concat(s.tasks.filter(t => !patch.tasks.some(p => p.id === t.id) && (t.status === 'sent' || t.result)).map(t => Object.assign({}, t, { status: 'sent' }))) : s.tasks.map(t => next.find(n => n.id === t.id) || t);
    }
    if (patch.materials) {
      const old = byId(s.materials), full = patch.materials.some(m => m.title);  // nunca se vacía por una lectura fallida
      const next = patch.materials.map(m => Object.assign({}, old.get(m.id) || {}, m));
      s.materials = full ? next : s.materials.map(m => next.find(n => n.id === m.id) || m);
    }
    if (patch.grades && patch.grades.length && G.Grades) {
      const r = G.Grades.mergeGrades(s.grades, patch.grades);
      s.grades = r.grades; s.gradesAt = new Date().toISOString();
      s.gradeNews = r.news.concat((s.gradeNews || []).filter(o => !r.news.some(n => n.id === o.id))).slice(0, 6);
    }
    if (patch.cards) { const have = new Set(s.cards.map(c => c.q)); s.cards = s.cards.concat(patch.cards.filter(c => !have.has(c.q))); }
    if (patch.detected) {
      const have = new Set(s.detected.map(d => d.id).concat(s.events.map(e => e.title + e.start)));
      s.detected = s.detected.concat(patch.detected.filter(d => !have.has(d.id) && !have.has(d.title + d.start)));
    }
    if (L) { L.triage(s); L.cleanDetected(s); }
    return s;
  }

  /* ---------- GitHub ---------- */
  const cfg = () => S().cloud || {};
  const ready = () => !!(cfg().token && cfg().repo) && !S().demo;
  async function gh(path, opt = {}) {
    const r = await fetch(API + path, Object.assign({}, opt, { headers: Object.assign({ Authorization: 'Bearer ' + cfg().token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, opt.body ? { 'Content-Type': 'application/json' } : {}) }));
    if (r.status === 404) return null;
    if (!r.ok) { const e = new Error('GitHub ' + r.status); e.status = r.status; throw e; }
    return r.status === 204 ? true : r.json();
  }
  const b64 = s => decodeURIComponent(escape(atob(s.replace(/\n/g, ''))));
  async function file(path) { const f = await gh(`/repos/${cfg().repo}/contents/${path}?t=${Date.now()}`); return f && f.content != null ? b64(f.content) : null; }
  /* archivo binario tal cual (Word, PowerPoint, Excel, PDF…) */
  async function blob(path) {
    const r = await fetch(`${API}/repos/${cfg().repo}/contents/${path}?t=${Date.now()}`, { headers: { Authorization: 'Bearer ' + cfg().token, Accept: 'application/vnd.github.raw', 'X-GitHub-Api-Version': '2022-11-28' } });
    if (r.status === 404) return null;
    if (!r.ok) { const e = new Error('GitHub ' + r.status); e.status = r.status; throw e; }
    return r.blob();
  }
  /* sube un adjunto del chat al buzón privado; devuelve su ruta */
  const toB64 = buf => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  async function upload(f) {
    const safe = (f.name || 'archivo').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w.\-]+/g, '_').slice(-60);
    const path = `adjuntos/${new Date().toISOString().slice(0, 7)}/${rid()}-${safe}`;
    await gh(`/repos/${cfg().repo}/contents/${path}`, { method: 'PUT', body: JSON.stringify({ message: 'micentro: adjunto', content: toB64(await f.arrayBuffer()) }) });
    return path;
  }
  /* copia de seguridad en tu buzón privado (sin el token): se hace sola y se recupera al reinstalar */
  const BK = 'copias/micentro.json';
  async function backup() {
    if (!ready()) return false;
    const cur = await gh(`/repos/${cfg().repo}/contents/${BK}?t=${Date.now()}`);
    const text = G.Store.export(), content = toB64(new TextEncoder().encode(text));
    await gh(`/repos/${cfg().repo}/contents/${BK}`, { method: 'PUT', body: JSON.stringify(Object.assign({ message: 'micentro: copia de seguridad', content }, cur && cur.sha ? { sha: cur.sha } : {})) });
    G.Store.update(s => (s.backupAt = new Date().toISOString()));
    return true;
  }
  async function backupInfo() {
    const t = await file(BK); if (!t) return null;
    let d; try { d = JSON.parse(t); } catch (e) { return null; }
    return { text: t, at: d.savedAt || null, balance: d.money && d.money.balance, moves: d.money && d.money.movements ? d.money.movements.length : 0 };
  }
  async function test() {
    const r = await gh(`/repos/${cfg().repo}`);
    if (!r) throw new Error('No encuentro el repositorio (o el token no tiene acceso)');
    if (!r.private) throw new Error('El repositorio debe ser privado');
    if (!r.permissions || !r.permissions.push) throw new Error('El token no puede escribir en el repositorio');
    return true;
  }

  /* ---------- encargos ---------- */
  const rid = () => Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 5);
  /* un mismo encargo (mismo agente y mismos datos) no se manda dos veces: evita dobles toques */
  const inflight = new Map();
  async function request(agent, payload = {}) {
    const key = agent + '|' + JSON.stringify(payload);
    if (inflight.has(key)) return inflight.get(key);
    const same = (S().pending || []).find(p => p.key === key && Date.now() - new Date(p.at) < 30 * 60e3);
    if (same) return same.id;
    const job = send(agent, payload, key).finally(() => inflight.delete(key));
    inflight.set(key, job);
    return job;
  }
  async function send(agent, payload, key) {
    const id = rid(), body = { id, agent, payload, memory: G.Learn ? G.Learn.forAgent(S(), Object.keys(AGENT).find(k => AGENT[k] === agent) || agent) : [], now: new Date().toISOString() };
    const issue = await gh(`/repos/${cfg().repo}/issues`, { method: 'POST', body: JSON.stringify({ title: `${PRO.includes(agent) ? 'micentro-pro' : 'micentro'}: ${agent}`, body: 'Encargo de la app MiCentro.\n\n```json\n' + JSON.stringify(body, null, 2) + '\n```' }) });
    G.Store.update(s => { (s.pending = s.pending || []).push({ id, agent, key, issue: issue && issue.number, at: body.now, label: payload.label || '', chat: payload.chat || '', ref: payload.task || payload.material || '' }); });
    poll();
    return id;
  }
  let timer = null;
  const listeners = [];
  async function check() {
    const P = (S().pending || []).slice();
    for (const p of P) {
      let res = null;
      try { const t = await file(`respuestas/${p.id}.json`); res = t && JSON.parse(t); } catch (e) { if (e.status === 401) { stopPoll(); return G.UI.toast('El token de GitHub ya no vale. Revísalo en Ajustes → Nube', 'x', 'var(--red)'); } }
      const old = Date.now() - new Date(p.at) > 30 * 60000;
      if (!res && !old) continue;
      G.Store.update(s => {
        s.pending = (s.pending || []).filter(x => x.id !== p.id);
        if (p.chat) {  /* respuesta del chat: solo texto, borrador, archivo y fechas detectadas */
          if (res && res.ok !== false && res.patch && res.patch.detected) merge(s, { detected: res.patch.detected }, G.Learn);
          const c = (s.chats = s.chats || {})[p.chat] = (s.chats[p.chat] || []);
          c.push(res ? { ai: true, id: p.id, text: res.reply || res.summary || 'Hecho.', draft: res.draft || null, file: res.file || null, clean: G.Clean && res.clean ? G.Clean.norm(res.clean) : null, det: (res.patch && res.patch.detected || []).length, ok: res.ok !== false, at: res.at || new Date().toISOString() }
                     : { ai: true, id: p.id, text: 'No me ha llegado respuesta de la nube. Prueba otra vez en un rato.', ok: false, at: new Date().toISOString() });
          s.chats[p.chat] = c.slice(-40);
        } else if (p.agent === 'accion') { if (G.Clean) G.Clean.result(s, p.id, res); }
        else if (res && res.ok !== false) { merge(s, res.patch, G.Learn); if (p.agent === 'correo' || p.agent === 'uni' || p.agent === 'agenda') { const k = Object.keys(AGENT).find(k => AGENT[k] === p.agent); if (s.agents[k]) s.agents[k].last = res.at || new Date().toISOString(); } }
        /* si un trabajo falla o no llega, no se queda "haciéndose" para siempre */
        const t = p.ref && s.tasks.find(x => x.id === p.ref); if (t && t.status === 'working') t.status = t.result ? 'review' : 'todo';
        const mt = p.ref && s.materials.find(x => x.id === p.ref); if (mt) { if (p.agent === 'apuntes') delete mt.working; if (p.agent === 'archivo') delete mt.bringing; }
        (s.cloudLog = s.cloudLog || []).unshift({ id: p.id, agent: p.agent, ok: !!(res && res.ok !== false), at: new Date().toISOString(), summary: res ? res.summary || '' : 'No ha respondido en 30 min', log: res ? res.log || [] : [] });
        s.cloudLog = s.cloudLog.slice(0, 30);
      });
      listeners.forEach(f => f(p, res));
    }
    if (!(S().pending || []).length) stopPoll();
  }
  function poll() { if (!timer && ready()) { timer = setInterval(() => check().catch(() => {}), 8000); if (timer.unref) timer.unref(); check().catch(() => {}); } }
  function stopPoll() { clearInterval(timer); timer = null; }
  /* briefing de la mañana (y lo último de cada agente) al abrir la app */
  async function sync() {
    if (!ready()) return;
    if ((S().pending || []).length) poll();
    try {
      const t = await file('respuestas/ultimo-manana.json'); if (!t) return;
      const r = JSON.parse(t), seen = S().cloudSeen || {};
      if (r.ok !== false && r.id + r.at !== seen.manana) { G.Store.update(s => { merge(s, r.patch, G.Learn); s.cloudSeen = Object.assign({}, seen, { manana: r.id + r.at }); s.brief = { text: r.summary, at: r.at }; }); listeners.forEach(f => f({ agent: 'manana', id: r.id }, r)); }
    } catch (e) {}
    /* las notas tienen su propio archivo: así salen al abrir aunque no haya resumen nuevo */
    try {
      const t = await file('notas/notas.json'), d = t && JSON.parse(t);
      if (d && d.at && d.at !== (S().cloudSeen || {}).notas) { G.Store.update(s => { merge(s, { grades: d.grades }, G.Learn); s.cloudSeen = Object.assign({}, s.cloudSeen, { notas: d.at }); s.gradesAt = d.at; }); listeners.forEach(f => f({ agent: 'manana' }, { ok: true })); }
    } catch (e) {}
  }

  /* ---------- interfaz que usan las vistas ---------- */
  const Cloud = {
    AGENT, merge, ready, test, file, blob, upload, backup, backupInfo, sync, request, on: f => listeners.push(f),
    /* Devuelve 'demo' (se simula) o 'queued' (encargo enviado a la nube) */
    async run(agent, ag, payload = {}, sub = '') {
      if (!ready()) { await G.UI.runSteps(ag.name === 'Tarea' ? 'Haciendo la tarea' : `Agente de ${ag.name.toLowerCase()}`, ag.color, ag.steps, sub || 'Demostración'); return 'demo'; }
      try { await request(AGENT[agent] || agent, Object.assign({ label: sub }, payload)); }
      catch (e) { G.UI.toast(e.status === 401 ? 'Token de GitHub no válido' : 'No llego a la nube. Prueba en un rato', 'x', 'var(--red)'); throw e; }
      G.UI.toast(ag.wait || `${ag.name}: en marcha. Te aviso al terminar`, 'spark', 'var(--uni)');
      return 'queued';
    },
    /* Acciones que envían algo: solo se llaman tras tu confirmación en pantalla */
    async action(name, data) {
      if (!ready()) return false;
      return request('accion', { name, data, label: name });   // id del encargo
    },
    ask(agent, q) {
      if (ready()) return request(AGENT[agent] || agent, { pregunta: q, label: q }).then(() => G.UI.toast('Pedido al agente', 'spark', 'var(--uni)'));
      G.Store.update(s => { (s.requests = s.requests || []).push({ agent, q, at: new Date().toISOString() }); });
      G.UI.toast('Apuntado para el agente', 'spark', 'var(--uni)');
    },
  };
  G.Cloud = Cloud;
})(typeof window !== 'undefined' ? window : globalThis);
