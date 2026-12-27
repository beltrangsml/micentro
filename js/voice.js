/* MiCentro · voz.
   Usa las voces del propio iPhone (gratis, sin internet). Elige la más natural que tengas:
   Premium > Mejorada (Enhanced) > Siri > normal, en español de España primero.
   Prepara el texto para que suene hablado (importes, horas, símbolos) y lo lee por frases,
   con pausas naturales. Funciones puras (score, speakable, sentences) probadas en Node. */
(function (G) {
  'use strict';
  const NOVELTY = /\b(eddy|flo|grandma|grandpa|abuel[oa]|reed|rocko|sandy|shelley|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|albert|fred|junior|kathy|ralph)\b/i;
  const NICE = /(m[oó]nica|marisol|paulina|jorge|diego|juan|lucia|luc[ií]a|elvira|alvaro|[aá]lvaro|helena|laura|pablo|dalia|jimena)/i;

  function score(v) {
    if (!v || !/^es/i.test(v.lang || '')) return -1;
    const n = (v.name || '') + ' ' + (v.voiceURI || '');
    if (NOVELTY.test(n)) return -1;
    let s = 0;
    if (/premium/i.test(n)) s += 60;
    if (/enhanced|mejorad|neural|natural/i.test(n)) s += 45;
    if (/siri/i.test(n)) s += 35;
    if (/compact/i.test(n)) s -= 15;
    if (/google/i.test(n)) s += 20;               // en ordenadores con Chrome
    if (/^es[-_]ES/i.test(v.lang)) s += 12; else if (/^es[-_](MX|US|419)/i.test(v.lang)) s += 6;
    if (NICE.test(n)) s += 8;
    if (v.localService) s += 2;
    return s;
  }
  const quality = v => { const n = (v.name || '') + ' ' + (v.voiceURI || ''); return /premium/i.test(n) ? 'Premium' : /enhanced|mejorad|neural|natural/i.test(n) ? 'Mejorada' : /siri/i.test(n) ? 'Siri' : 'Estándar'; };
  const label = v => (v.name || '').replace(/\s*\((enhanced|premium|mejorada|compact)\)/ig, '').replace(/com\.apple\.\S+/i, '').replace(/^(microsoft|google)\s+/i, '').replace(/\s+-\s+.*$/, '').replace(/\s*\(espa[ñn]ol.*\)$/i, '').trim();

  /* Texto escrito -> texto para decir en voz alta */
  function speakable(t) {
    return String(t || '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/(\d{1,3}(?:\.\d{3})*),(\d{2})\s?€/g, (_, e, c) => `${e.replace(/\./g, '')} euros${c !== '00' ? ' con ' + +c : ''}`)
      .replace(/(\d{1,3}(?:\.\d{3})*)\s?€/g, (_, e) => `${e.replace(/\./g, '')} euros`)
      .replace(/(\b(?:(?:a|de|hasta|desde) )?las? |\b(?:de|hasta|desde|a) )?\b([01]?\d|2[0-3]):([0-5]\d)\b/g, (_, pre, h, m) => (pre || 'a las ') + +h + (m === '00' ? '' : m === '30' ? ' y media' : ' y ' + +m))
      .replace(/\s?·\s?/g, ', ').replace(/\s?—\s?/g, ', ')
      .replace(/(\d+)\s?%/g, '$1 por ciento')
      .replace(/\bH₀\b/g, 'hache cero').replace(/\bH₁\b/g, 'hache uno').replace(/α/g, 'alfa').replace(/β/g, 'beta')
      .replace(/\s+/g, ' ').replace(/\s+([.,;:!?])/g, '$1').trim();
  }
  /* En frases cortas: cada una es una pausa natural */
  const sentences = t => (speakable(t).match(/[^.!?;:]+[.!?;:]*/g) || []).map(s => s.trim()).filter(s => s.length > 1);

  /* ---------- en el navegador ---------- */
  const has = () => typeof speechSynthesis !== 'undefined';
  let cache = [];
  const load = () => { if (has()) cache = speechSynthesis.getVoices(); return cache; };
  if (has()) { load(); speechSynthesis.addEventListener && speechSynthesis.addEventListener('voiceschanged', load); }
  const list = () => (cache.length ? cache : load()).filter(v => score(v) >= 0).sort((a, b) => score(b) - score(a));
  function current() {
    const want = G.Store && G.Store.s.settings.voice, L = list();
    return (want && L.find(v => v.voiceURI === want)) || L[0] || null;
  }
  let speaking = false;
  function stop() { speaking = false; if (has()) speechSynthesis.cancel(); }
  /* Lee el texto. Devuelve una promesa que acaba al terminar (o al parar). */
  function say(text, { voice, rate } = {}) {
    if (!has()) return Promise.resolve(false);
    stop(); speaking = true;
    try { if (navigator.audioSession) navigator.audioSession.type = 'auto'; } catch (e) { /* sin control de audio */ }
    const v = voice || current(), parts = sentences(text);
    const r = rate || (G.Store && G.Store.s.settings.voiceRate) || 1;
    return new Promise(done => {
      let i = 0;
      const next = () => {
        if (!speaking || i >= parts.length) { speaking = false; return done(true); }
        const u = new SpeechSynthesisUtterance(parts[i++]);
        if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'es-ES';
        u.rate = r * (v && quality(v) === 'Estándar' ? 0.95 : 1); u.pitch = 1;
        u.onend = () => setTimeout(next, /[.!?]$/.test(u.text) ? 140 : 60);
        u.onerror = () => { speaking = false; done(false); };
        speechSynthesis.speak(u);
      };
      next();
    });
  }

  G.Voice = { score, quality, label, speakable, sentences, list, current, say, stop, get speaking() { return speaking; } };
})(typeof window !== 'undefined' ? window : globalThis);
