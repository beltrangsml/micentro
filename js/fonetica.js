/* MiCentro · fonética del español de España.
   Convierte texto en sonidos (alfabeto fonético) para la voz propia: letras, acentos, enlaces entre
   palabras y números en palabras. Todo por reglas y sin descargas. Funciones puras, probadas en Node. */
(function (G) {
  'use strict';
  /* ---------- números en palabras ---------- */
  const U = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve'];
  const D = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
  const H = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'];
  const apo = t => t.replace(/veintiuno$/, 'veintiún').replace(/uno$/, 'un');   // «un» y «veintiún» delante de lo que se cuenta
  function num(n) {
    n = Math.floor(Math.abs(+n)); if (!isFinite(n) || n > 999999999999) return String(n).split('').map(x => U[x] || '').join(' ');
    if (n < 30) return U[n];
    if (n < 100) return D[Math.floor(n / 10)] + (n % 10 ? ' y ' + U[n % 10] : '');
    if (n === 100) return 'cien';
    if (n < 1000) return H[Math.floor(n / 100)] + (n % 100 ? ' ' + num(n % 100) : '');
    if (n < 1e6) { const m = Math.floor(n / 1000), r = n % 1000; return (m === 1 ? 'mil' : apo(num(m)) + ' mil') + (r ? ' ' + num(r) : ''); }
    const m = Math.floor(n / 1e6), r = n % 1e6; return (m === 1 ? 'un millón' : apo(num(m)) + ' millones') + (r ? ' ' + num(r) : '');
  }
  const LETRA = { a: 'a', b: 'be', c: 'ce', d: 'de', e: 'e', f: 'efe', g: 'ge', h: 'hache', i: 'i', j: 'jota', k: 'ka', l: 'ele', m: 'eme', n: 'ene', ñ: 'eñe', o: 'o', p: 'pe', q: 'cu', r: 'erre', s: 'ese', t: 'te', u: 'u', v: 'uve', w: 'uve doble', x: 'equis', y: 'i griega', z: 'zeta' };
  /* palabras que no se leen como se escriben */
  const RARAS = { marketing: 'marquéting', ranking: 'ránking', méxico: 'méjico', mexicano: 'mejicano', mexicana: 'mejicana', facebook: 'feisbuk', instagram: 'ínstagram', pizza: 'pitsa', full: 'ful', click: 'clic', email: 'imeil', emails: 'imeils', gmail: 'yimeil', online: 'onlain', feedback: 'fídbak', whatsapp: 'guásap', netflix: 'nétflix', spotify: 'espótifai', amazon: 'ámazon', bizum: 'bísum', iphone: 'aifon', software: 'sófgüer', app: 'ap', apps: 'aps', canvas: 'cánvas', word: 'güord', powerpoint: 'páuerpoint', excel: 'éxel', youtube: 'yutub', google: 'gúguel', apple: 'ápel', microsoft: 'máicrosoft', icloud: 'aiclaud', imagin: 'imáyin', link: 'linc', web: 'güeb', test: 'tes', sr: 'señor', sra: 'señora', dr: 'doctor', dra: 'doctora', prof: 'profesor', ud: 'usted', uds: 'ustedes', etc: 'etcétera', núm: 'número', pág: 'página', págs: 'páginas', min: 'minutos', km: 'kilómetros', kg: 'kilos', wifi: 'güifi', claude: 'clod', micentro: 'mi centro', ok: 'okei' };
  /* escribe con letras todo lo que no lo esté */
  function words(t) {
    return String(t || '').normalize('NFC')
      .replace(/https?:\/\/\S+/g, ' un enlace ').replace(/([\w.+-]+)@([\w-]+)\.(\w+)/g, '$1 arroba $2 punto $3')
      .replace(/\p{Extended_Pictographic}|\uFE0F/gu, ' ')
      .replace(/(\d)\.(?=\d{3}(?!\d))/g, '$1')
      .replace(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/g, (m, d, me, y) => { const M = ['', 'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'][+me]; return M && +d < 32 ? `${d} de ${M}${y ? ' de ' + (y.length === 2 ? '20' + y : y) : ''}` : m; })
      .replace(/\s?€/g, ' euros').replace(/(\d)\s?%/g, '$1 por ciento').replace(/&/g, ' y ').replace(/\+/g, ' más ').replace(/=/g, ' igual a ').replace(/(\d)\s?[xX×]\s?(\d)/g, '$1 por $2')
      .replace(/(^|\s)-(\d)/g, '$1menos $2')
      .replace(/([a-záéíóúñ])(\d)/gi, '$1 $2').replace(/(\d)([a-záéíóúñ])/gi, '$1 $2')
      .replace(/(\d+)([.,])(\d+)/g, (_, a, c, b) => `${num(a)} ${c === '.' ? 'punto' : 'coma'} ${b.length > 2 || b[0] === '0' ? b.split('').map(x => U[x]).join(' ') : num(b)}`)
      .replace(/\b([1-9])\s?(?:º|ª|\.[ºª])/g, (m, n) => ['', 'primer', 'segund', 'tercer', 'cuart', 'quint', 'sext', 'séptim', 'octav', 'noven'][n] + (/ª/.test(m) ? 'a' : 'o'))
      .replace(/\b(la|las) 1\b/g, 'la una')
      .replace(/(\d+)(?=\s+([a-záéíóúñ]+))/gi, (_, n, w) => { const x = num(n); return /^(de|del|y|e|o|a|en|por|que|con|coma|es|son|menos|punto)$/i.test(w) ? x : /((as|a|ciones|dades|siones)|^(clases|veces|tardes|noches|partes|series|bases))$/i.test(w) && !/^(días|día|temas|tema|problemas|idiomas|programas)$/i.test(w) ? x.replace(/uno$/, 'una').replace(/cientos/g, 'cientas') : apo(x); })
      .replace(/\d+/g, n => num(n))
      .replace(/\b(?=[IVX]{2,})(X{0,3})(IX|IV|V?I{0,3})\b/g, (m, x, u) => num(x.length * 10 + ({ IX: 9, IV: 4 }[u] || (u[0] === 'V' ? 5 + u.length - 1 : u.length))))
      .replace(/\b[A-ZÑ](?= (?:cero|uno|dos|tres)\b)/g, c => LETRA[c.toLowerCase()] || c)
      .replace(/\b[A-ZÑ]{2,5}\b/g, s => /[AEIOU]/.test(s) && s.length > 3 ? s : s.split('').map(c => LETRA[c.toLowerCase()] || c).join(' '))
      .replace(/\s+/g, ' ').trim();
  }

  /* ---------- de letras a sonidos ---------- */
  const V = 'aeiouáéíóúü', STRONG = 'aeoáéíóú', isV = c => !!c && V.includes(c), plain = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', ü: 'u' };
  /* sin acento propio (se apoyan en la siguiente) y con acento suave */
  const CLIT = new Set('el la los las lo de del a al y e o u en con por que se me te le les nos os mi tu su mis tus sus si ni sin'.split(' '));
  const SOFT = new Set('para pero sobre entre desde porque cuando como aunque donde hasta nuestro nuestra nuestros nuestras sino contra según durante pues mientras cual cuales quien quienes'.split(' '));

  /* una palabra -> [{s:sonido, v:es vocal con acento posible, st:1 fuerte 2 suave}] */
  function word(w) {
    const out = [], n = w.length; let i = 0;
    const put = (s, o) => out.push(Object.assign({ s }, o));
    while (i < n) {
      const c = w[i], d = w[i + 1], e = w[i + 2], p = w[i - 1];
      if (isV(c)) {
        const acc = 'áéíóú'.includes(c), b = plain[c] || c;
        const weak = x => x === 'i' || x === 'u' || x === 'ü';
        if (weak(c) && isV(d) && !(weak(d) && c === d)) {                       // diptongo creciente: ia, ue…
          const g = b === 'i' ? 'j' : 'w', cl = /(?:[bcdfgpt][lr]|rr)$/.test(w.slice(0, i));
          if (g === 'j' && cl) { put('i', { v: 1, glide: 1 }); put('ʲ'); i++; continue; }
          if (i === 0 && g === 'w') put('w'); else if (i === 0) put('ʝ'); else put(g);
          i++; continue;
        }
        put(b, { v: 1, acc });
        if (acc && (c === 'í') && isV(d)) put('ʲ');
        if (STRONG.includes(c) && c !== 'í' && c !== 'ú' && d && (weak(d) || (d === 'y' && i + 2 === n)) && !(isV(e) && !(d === 'u' && 0))) { put(d === 'u' || d === 'ü' ? 'ʊ' : 'ɪ'); i++; }   // diptongo decreciente: ai, eu, hoy
        i++; continue;
      }
      if (c === 'h') { i++; continue; }
      if (c === 'c' && d === 'k') { i++; continue; }
      if (c === 'c') { if (d === 'h') { put('t'); put('ʃ'); i += 2; } else { put('eiéí'.includes(d || '-') ? 'θ' : 'k'); i++; } continue; }
      if (c === 'z' || c === 'ç') { put('θ'); i++; continue; }
      if (c === 'q') { put('k'); i += d === 'u' && 'eiéí'.includes(e || '-') ? 2 : 1; continue; }
      if (c === 'g') { if (d && 'eiéí'.includes(d)) { put('x'); i++; } else if (d === 'u' && e && 'eiéí'.includes(e)) { put('G'); i += 2; } else { put('G'); i++; } continue; }
      if (c === 'j') { put('x'); i++; continue; }
      if (c === 'x') { if (i === 0) put('s'); else { put('k'); put('s'); } i++; continue; }
      if (c === 'l') { if (d === 'l') { put(i + 2 === n ? 'l' : 'ʎ'); i += 2; } else { put('l'); i++; } continue; }
      if (c === 'ñ') { put('ɲ'); i++; continue; }
      if (c === 'y') { if (n === 1) put('i', { v: 1 }); else if (i + 1 === n) { if (p === 'u') put('j'); else put('i', { v: 1 }); } else if (isV(d)) put('ʝ'); else put('i', { v: 1 }); i++; continue; }
      if (c === 'n' && w.slice(i) === 'ng') { put('ŋ'); break; }
      if (c === 'r') { if (d === 'r') { put('r'); i += 2; } else { put(i === 0 || 'nls'.includes(p) ? 'r' : 'ɾ'); i++; } continue; }
      if (c === 'b' || c === 'v') { put('B'); i++; continue; }
      if (c === 'd') { put(i + 1 === n && n > 2 ? 'd' : 'D'); i++; continue; }
      if (c === 'p' && d === 't') { put('p'); put('ː'); i++; continue; }
      if (c === 'p' && i === 0 && 'st'.includes(d || '-')) { i++; continue; }
      if (c === 'w') { put('w'); i++; continue; }
      if (c === 's' && d === 'h') { put('ʃ'); i += 2; continue; }
      if (c === d && 'fmnpstkg'.includes(c) && c !== 'n') { i++; continue; }
      if (/[a-z]/.test(c)) put(c);
      i++;
    }
    /* acento: donde está escrito; si no, por la regla */
    const vs = out.filter(x => x.v && !x.glide); if (!vs.length) return out;
    let k = vs.findIndex(x => x.acc); if (k < 0) k = /[aeiouns]$/.test(w) && !/[aeou]y$/.test(w) ? Math.max(0, vs.length - 2) : vs.length - 1;
    const all = out.filter(x => x.v), kk = all.indexOf(vs[k]);
    const men = /^(.{3,})mente$/.exec(w);
    if (men && k === vs.length - 2) { const a = word(men[1]).filter(x => x.v), q = a.findIndex(x => x.st === 1); if (q >= 0 && all[q]) all[q].st = 1; vs[k].st = 1; }
    else { vs[k].st = 1; for (let j = 0; j + 2 <= kk; j += 2) all[j].st = 2; }
    return out;
  }

  /* frase -> cadena de sonidos */
  function ipa(text) {
    const toks = words(text).toLowerCase().match(/[a-záéíóúüñç]+|[.,;:!?]/g) || [];
    const seq = [];
    toks.flatMap(t => (RARAS[t] || t).split(' ')).forEach(t => {
      if (/^[.,;:!?]$/.test(t)) return seq.push({ p: t });
      if (t.length < 6 && !/[aeiouyáéíóú]/.test(t)) return t.split('').forEach(c => seq.push({ w: LETRA[c] || c, ph: word((LETRA[c] || c).split(' ')[0]) }));
      const ph = word(t);
      if (CLIT.has(t)) ph.forEach(x => delete x.st); else if (SOFT.has(t)) ph.forEach(x => { if (x.st === 1) x.st = 2; else delete x.st; });
      if (ph.length) seq.push({ w: t, ph });
    });
    let s = '', prev = '';   // prev: último sonido, para suavizar b, d y g entre vocales
    seq.forEach((x, n) => {
      if (x.p) { s += x.p; prev = ''; return; }
      if (s && !/ $/.test(s)) s += ' ';
      const nx = seq[n + 1], next = nx && nx.ph ? nx.ph[0] : null;
      x.ph.forEach((q, i) => {
        const f = x.ph[i + 1] || next, f2 = x.ph[i + 2] || (x.ph[i + 1] ? next : null); let c = q.s;
        if (c === 'B') c = !prev || prev === 'm' || prev === 'n' ? 'b' : 'β';
        else if (c === 'D') c = !prev || prev === 'n' || prev === 'm' || (prev === 'l' && i) ? 'd' : 'ð';
        else if (c === 'G') c = f && f.s === 'm' && x.ph[i + 1] ? 'k' : !prev || prev === 'ŋ' || prev === 'n' || (f && (f.s === 'n' || f.s === 'm') && x.ph[i + 1]) ? 'ɡ' : 'ɣ';
        else if (c === 'n' && f) { if ('Bp'.includes(f.s) || (f.s === 'f' && f2 && 'lɾ'.includes(f2.s))) c = 'm'; else if (f.s === 'G') c = 'ŋ'; }
        else if (c === 'e' && q.st === 1 && f && f.s === 'n' && x.ph[i + 1] && f2 && x.ph[i + 2] && !f2.v && f2.s !== 'j' && f2.s !== 'w') c = 'ɛ';
        if (q.st) s += q.st === 1 ? 'ˈ' : 'ˌ';
        s += c; prev = c;
        if (c === 'i' && q.v && !x.ph[i + 1] && next && next.v) s += 'ʲ';
      });
    });
    return s;
  }
  /* sonidos -> números que entiende la voz (los diptongos cuentan como un sonido) */
  const PAIR = ['aɪ', 'aʊ', 'eɪ', 'oʊ', 'ɔɪ'];
  function ids(phon, map) {
    const o = [map['^'][0], 0];
    for (let i = 0; i < phon.length; i++) { const two = phon.substr(i, 2), c = PAIR.includes(two) && map[two] ? (i++, two) : phon[i]; if (map[c]) o.push(map[c][0], 0); }
    o.push(map.$[0]); return o;
  }
  G.Fonetica = { num, words, word, ipa, ids };
})(typeof window !== 'undefined' ? window : globalThis);
