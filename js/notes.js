/* MiCentro · biblioteca de apuntes. Puro: sin navegador, se prueba en Node.
   nota = { id, subject, title, kind: 'temas'|'kit', path, at, instr, track, css, temas: [{ id, n, title, subs: [{ id, n, title, page }] }], versions: [{ path, at, cambio }] }
   data = lo que guardan los propios apuntes (vistos, posición…): { clave: 'texto' }. Vive en s.noteData[id]. */
(function (G) {
  'use strict';
  const TRACK = { store: 'mc', field: 'known', strip: '' };
  const okPath = p => typeof p === 'string' && /^apuntes\/[\w\-./]+\.html$/.test(p) && !p.includes('..');

  function norm(n) {
    if (!n || !n.id || !okPath(n.path)) return null;
    const temas = (n.temas || []).map((t, i) => ({ id: String(t.id || 't' + (i + 1)), n: t.n == null ? i + 1 : t.n, title: String(t.title || 'Tema'),
      subs: (t.subs || []).filter(x => x && x.id).map(x => ({ id: String(x.id), n: x.n == null ? '' : String(x.n), title: String(x.title || ''), page: x.page ? String(x.page) : '' })) }));
    return Object.assign({}, n, { id: String(n.id), subject: String(n.subject || ''), title: String(n.title || 'Apuntes'), kind: n.kind === 'kit' ? 'kit' : 'temas', temas, versions: (n.versions || []).filter(v => v && okPath(v.path)) });
  }
  /* full: lista completa (índice). Si no, cambia o añade solo las que vienen */
  function merge(old, next, full) {
    const nn = (next || []).map(norm).filter(Boolean); if (full) return nn;
    const m = new Map((old || []).map(x => [x.id, x])); nn.forEach(x => m.set(x.id, x)); return [...m.values()];
  }
  const subs = n => n.temas.reduce((a, t) => a.concat(t.subs.map(x => Object.assign({ tema: t }, x))), []);
  const byNum = (a, b) => String(a.temas[0] && a.temas[0].n).localeCompare(String(b.temas[0] && b.temas[0].n), 'es', { numeric: true });
  const ofSubject = (list, id) => (list || []).filter(n => n.subject === String(id)).sort(byNum);

  function read(n, data) { const t = n.track || TRACK; try { return JSON.parse((data || {})[t.store]) || {}; } catch (e) { return {}; } }
  const keyOf = (n, id) => { const p = (n.track || TRACK).strip || ''; return p && id.startsWith(p) ? id.slice(p.length) : id; };
  const isKnown = (n, data, id) => { const k = read(n, data)[(n.track || TRACK).field]; return !!(k && k[keyOf(n, id)]); };
  function progress(n, data) {
    const known = read(n, data)[(n.track || TRACK).field] || {}, all = subs(n), done = all.filter(x => known[keyOf(n, x.id)]).length;
    return { done, total: all.length, pct: all.length ? Math.round(done / all.length * 100) : 0, next: all.find(x => !known[keyOf(n, x.id)]) || null };
  }
  /* marcar un apartado desde el índice: escribe donde lo leen los propios apuntes */
  function setKnown(n, data, id, on) {
    const t = n.track || TRACK, d = Object.assign({}, data), o = read(n, d), f = Object.assign({}, o[t.field]);
    if (on) f[keyOf(n, id)] = true; else delete f[keyOf(n, id)];
    d[t.store] = JSON.stringify(Object.assign({}, o, { [t.field]: f })); return d;
  }

  /* ---------- repaso espaciado ---------- */
  const DAY = 864e5, FIRST = [1 / 1440, 10 / 1440, 1, 4];   // otra vez · difícil · bien · fácil (en días)
  function rate(st, v, now = Date.now()) {
    const o = st || {}, iv = o.iv || 0;
    const next = v === 0 ? FIRST[0] : v === 1 ? Math.max(FIRST[1], iv >= 1 ? iv * 1.2 : 0) : v === 2 ? (iv >= 1 ? iv * 2.2 : FIRST[2]) : (iv >= 1 ? iv * 3.2 : FIRST[3]);
    const days = Math.min(120, next >= 1 ? Math.round(next) : next);
    return { iv: days, due: now + days * DAY, n: (o.n || 0) + 1, bad: (o.bad || 0) + (v === 0 ? 1 : 0) };
  }
  const every = (st, v) => { const d = rate(st, v, 0).iv; return d < 1 ? Math.max(1, Math.round(d * 1440)) + ' min' : d === 1 ? '1 día' : d + ' días'; };
  /* primero las que tocan (más atrasadas antes) y luego las nuevas */
  function due(cards, state, note, now = Date.now()) {
    const st = state || {}, c = (cards || []).filter(x => !note || x.note === note);
    const late = c.filter(x => st[x.q] && st[x.q].due <= now).sort((a, b) => st[a.q].due - st[b.q].due);
    return late.concat(c.filter(x => !st[x.q]));
  }

  /* ---------- documento que se pinta en un marco aislado ----------
     El marco no puede leer la app ni salir a internet. Lo que quiere guardar pasa por mensajes. */
  const json = o => JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  function shim(cfg) {
    const m = Object.assign({}, cfg.data); let t = 0;
    const post = o => { try { parent.postMessage(o, '*'); } catch (e) {} };
    const flush = () => { clearTimeout(t); t = 0; post({ mc: 'save', data: m }); };
    const out = () => { if (!t) t = setTimeout(flush, 150); };
    const ls = { getItem: k => (Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null), setItem: (k, v) => { m[k] = String(v); out(); }, removeItem: k => { delete m[k]; out(); }, clear: () => { Object.keys(m).forEach(k => delete m[k]); out(); }, key: i => Object.keys(m)[i] || null, get length() { return Object.keys(m).length; } };
    try { Object.defineProperty(window, 'localStorage', { value: ls, configurable: true }); } catch (e) {}
    window.addEventListener('pagehide', () => { if (t) flush(); });
    document.addEventListener('click', e => { const b = e.isTrusted && e.target.closest && e.target.closest('button,a,label,summary,select,[onclick]'); if (b) post({ mc: 'tap', done: b.matches('.se') && !b.closest('.visto') }); }, true);
    const el = id => document.getElementById(id);
    const go = id => { const x = el(id); if (!x) return; const g = document.querySelector('[data-go="' + id.replace(/^c-/, '') + '"]'); if (g) g.click(); else x.scrollIntoView(); };
    window.addEventListener('message', e => { if (e.source !== parent || !e.data) return; if (e.data.mc === 'go') go(e.data.id); });
    let cur = '', tick = 0;
    const where = () => { tick = 0; let c = ''; for (const id of cfg.ids) { const x = el(id); if (x && x.offsetParent !== null && x.getBoundingClientRect().top < innerHeight * .4) c = id; } if (c !== cur) { cur = c; post({ mc: 'at', id: c }); } };
    window.addEventListener('scroll', () => { if (!tick) tick = setTimeout(where, 160); }, { passive: true });
    document.addEventListener('DOMContentLoaded', () => { setTimeout(() => { if (cfg.start) go(cfg.start); where(); post({ mc: 'ready' }); }, 60); });
  }
  /* lector de los apuntes por temas: marca lo que ya te sabes, tamaño y fondo */
  function reader(claro) {
    let S; try { S = JSON.parse(localStorage.getItem('mc')) || {}; } catch (e) { S = {}; } S.known = S.known || {};
    const save = () => localStorage.setItem('mc', JSON.stringify(S)), root = document.documentElement;
    const look = () => { root.classList.toggle('claro', S.claro == null ? claro : S.claro); root.style.setProperty('--z', S.z || 1); };
    look();
    document.addEventListener('DOMContentLoaded', () => {
      const L = [...document.querySelectorAll('section.sub[id]')];
      L.forEach(s => {
        const b = document.createElement('div'); b.className = 'pie';
        b.innerHTML = '<button class="se"></button><button class="mas">Explícamelo mejor</button>'; s.append(b);
        const k = b.firstChild, paint = () => { const on = !!S.known[s.id]; s.classList.toggle('visto', on); k.textContent = on ? '✓ Me lo sé' : 'Ya me lo sé'; };
        k.onclick = () => { if (S.known[s.id]) delete S.known[s.id]; else S.known[s.id] = true; save(); paint(); };
        b.lastChild.onclick = () => parent.postMessage({ mc: 'ask', id: s.id }, '*'); paint();
      });
      const bar = document.createElement('i'); bar.className = 'leido'; document.body.append(bar);
      addEventListener('scroll', () => { bar.style.width = 100 * scrollY / Math.max(1, root.scrollHeight - innerHeight) + '%'; }, { passive: true });
    });
    addEventListener('message', e => { if (e.source !== parent || !e.data) return; if (e.data.mc === 'claro') { S.claro = !(S.claro == null ? claro : S.claro); save(); look(); } if (e.data.mc === 'z') { S.z = Math.min(1.3, Math.max(.9, Math.round(((S.z || 1) + e.data.d) * 100) / 100)); save(); look(); } });
  }
  const CSS = `:root{--bg:#0a0f18;--c:#131b29;--c2:#1c273a;--tx:#f6f7fa;--t2:#ccd1dc;--g:#929bad;--l:rgba(255,255,255,.1);--a:#9db8f0;--ok:#4fdca3;--no:#ff857c;--am:#f3c04d;--ro:#ff8a75;--z:1}
html.claro{--bg:#eff3f9;--c:#fff;--c2:#eef2f9;--tx:#101c36;--t2:#3a4863;--g:#5c6a85;--l:rgba(20,30,56,.1);--a:#1f4b9e;--ok:#1a7354;--no:#b8322a;--am:#8a5a00;--ro:#b8412d}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%;background:var(--bg)}
body{margin:0;padding:6px 18px 120px;color:var(--tx);background:var(--bg);font:calc(17px*var(--z))/1.62 -apple-system,"Segoe UI",system-ui,sans-serif;overflow-wrap:break-word}
article.tema>header{padding:18px 0 6px}article.tema>header h1{font-size:1.75em;line-height:1.15;letter-spacing:-.02em;margin:0 0 .35em}article.tema>header p{color:var(--t2);margin:0}
section.sub{background:var(--c);border:1px solid var(--l);border-radius:18px;padding:20px 18px 14px;margin:16px 0;scroll-margin-top:12px}
section.sub.visto{border-color:color-mix(in srgb,var(--ok) 45%,transparent)}
h1,h2{font-family:ui-serif,"New York","Iowan Old Style",Georgia,serif;font-weight:600}h2{font-size:1.28em;line-height:1.25;letter-spacing:-.015em;margin:0 0 .2em}h3{font-size:1.06em;margin:1.4em 0 .3em}
.pag{display:block;font-size:.8em;color:var(--g);margin-bottom:.8em}p{margin:.75em 0}ul,ol{padding-left:1.2em;margin:.7em 0}li{margin:.35em 0}
.idea,.def,.clave,.ej,.ojo,.truco,.fuera{border-radius:14px;padding:12px 14px;margin:14px 0;background:var(--c2);border-left:3px solid var(--g)}
.idea{border-color:var(--a)}.def{border-color:#7db4ff}.clave{border-color:var(--am)}.ej{border-color:var(--ok)}.ojo{border-color:var(--no)}.truco{border-color:var(--ro)}.fuera{border-style:dashed;border-width:1px;border-color:var(--am)}
.idea:before,.def:before,.clave:before,.ej:before,.ojo:before,.truco:before,.fuera:before{display:block;font-weight:600;font-size:.82em;margin-bottom:2px;color:var(--g)}
.idea:before{content:"En una frase"}.def:before{content:"Definición"}.clave:before{content:"Idea clave"}.ej:before{content:"Ejemplo"}.ojo:before{content:"Ojo en el examen"}.truco:before{content:"Para acordarte"}.fuera:before{content:"Esto no está en tu temario"}
.idea>:first-child,.def>:first-child,.clave>:first-child,.ej>:first-child,.ojo>:first-child,.truco>:first-child,.fuera>:first-child{margin-top:0}
.tabla{overflow-x:auto;margin:14px -4px}table{border-collapse:collapse;width:100%;font-size:.9em;line-height:1.45}th,td{text-align:left;vertical-align:top;padding:9px 10px;border-bottom:1px solid var(--l)}th{color:var(--g);font-weight:600}
svg,img{max-width:100%;height:auto}figure{margin:16px 0}figcaption{font-size:.84em;color:var(--g);margin-top:6px}
details{border-top:1px solid var(--l);padding:11px 0}summary{cursor:pointer;font-weight:600}details p{color:var(--t2)}
.pie{display:flex;gap:8px;margin-top:16px;padding-top:12px;border-top:1px solid var(--l)}.pie button{flex:1;min-height:44px;border:0;border-radius:12px;background:var(--c2);color:var(--t2);font:500 15px -apple-system,"Segoe UI",system-ui,sans-serif}.visto .se{color:var(--ok);animation:pop .4s cubic-bezier(.2,.8,.2,1)}.pie button:active{filter:brightness(1.25)}@keyframes pop{35%{transform:scale(.93)}70%{transform:scale(1.04)}}@media (prefers-reduced-motion:reduce){*{animation:none!important}}
.leido{position:fixed;top:0;left:0;height:3px;width:0;background:#c94a35}a{color:var(--a)}`;
  function doc(n, html, data, start, claro) {
    const ids = subs(n).map(x => x.id), cfg = json({ data: data || {}, ids, start: start || '' }), nonce = 'n' + Math.random().toString(36).slice(2), kit = n.kind === 'kit';
    const csp = `default-src 'none'; img-src data: blob:; media-src data: blob:; font-src data:; style-src 'unsafe-inline'; script-src ${kit ? "'unsafe-inline'" : `'nonce-${nonce}'`}; form-action 'none'; base-uri 'none'`;
    const head = `<meta http-equiv="Content-Security-Policy" content="${csp}"><script nonce="${nonce}">(${shim})(${cfg});</script>`;
    if (kit) {
      const h = /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, m => m + head) : head + html;
      const css = n.css ? `<style>${String(n.css).replace(/<\//g, '')}</style>` : '';
      return css ? (/<\/body>/i.test(h) ? h.replace(/<\/body>(?![\s\S]*<\/body>)/i, () => css + '</body>') : h + css) : h;
    }
    const body = (/<body[^>]*>([\s\S]*)<\/body>/i.exec(html) || [0, html])[1];
    return `<!doctype html><html lang="${/^[a-z]{2}$/.test(n.lang || '') ? n.lang : 'es'}"><head><meta charset="utf-8">${head}<meta name="viewport" content="width=device-width,initial-scale=1"><style>${CSS}</style><script nonce="${nonce}">(${reader})(${!!claro});</script></head><body>${body}</body></html>`;
  }

  G.Notes = { norm, merge, subs, ofSubject, progress, isKnown, setKnown, rate, every, due, doc, okPath };
})(typeof window !== 'undefined' ? window : globalThis);
