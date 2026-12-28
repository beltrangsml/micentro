/* MiCentro · sonidos. Clics cortos y suaves al estilo del iPhone, creados aquí mismo:
   no hay archivos ni descargas. Respetan el modo silencio y no cortan la música. */
(function (G) {
  'use strict';
  /* cada sonido es una lista de golpes: tono (hz → hz2), ruido, inicio, caída y volumen */
  const KIT = {
    tap:  [{ hz: 1150, hz2: 620, d: .007, v: .34 }, { noise: .5, d: .0022, v: .26 }],
    tab:  [{ hz: 1500, hz2: 900, d: .008, v: .30 }, { noise: .6, d: .002, v: .22 }],
    back: [{ hz: 820, hz2: 430, d: .009, v: .36 }, { noise: .3, d: .0025, v: .22 }],
    on:   [{ hz: 880, hz2: 700, d: .009, v: .30 }, { noise: .5, d: .002, v: .2 }, { at: .055, hz: 1480, hz2: 1300, d: .016, v: .30 }],
    off:  [{ hz: 1300, hz2: 1100, d: .010, v: .28 }, { noise: .5, d: .002, v: .2 }, { at: .055, hz: 720, hz2: 560, d: .016, v: .32 }],
    done: [{ hz: 1046.5, d: .075, v: .20 }, { hz: 2093, d: .03, v: .05 }, { at: .085, hz: 1568, d: .13, v: .20 }, { at: .085, hz: 3136, d: .045, v: .045 }],
    send: [{ hz: 420, hz2: 1250, d: .05, v: .17, up: .018, glide: .11 }, { noise: .35, d: .035, v: .1, up: .02 }],
    /* mantener pulsado, tirar para actualizar, apunte de dinero, respuesta que llega, papelera y empezar a hablar */
    menu: [{ hz: 240, hz2: 170, d: .014, v: .5 }, { noise: .25, d: .003, v: .2 }, { at: .03, hz: 900, hz2: 1150, d: .012, v: .12 }],
    pop:  [{ hz: 520, hz2: 980, d: .018, v: .3, glide: .03 }, { noise: .4, d: .002, v: .14 }],
    pay:  [{ hz: 1396.9, d: .09, v: .17 }, { hz: 2793.8, d: .04, v: .05 }, { at: .1, hz: 1864.7, d: .12, v: .18 }, { at: .1, hz: 3729.3, d: .07, v: .05 }],
    recv: [{ hz: 880, hz2: 1174.7, d: .05, v: .2, up: .004, glide: .05 }, { at: .075, hz: 1318.5, d: .11, v: .17, up: .003 }, { at: .075, hz: 2637, d: .04, v: .03 }],
    del:  [{ noise: .22, d: .03, v: .34, up: .012 }, { at: .05, noise: .5, d: .018, v: .26 }, { at: .1, noise: .16, d: .03, v: .4 }, { at: .1, hz: 150, hz2: 95, d: .03, v: .26 }],
    oye:  [{ hz: 587.3, d: .06, v: .16, up: .006 }, { hz: 1174.7, d: .03, v: .05 }, { at: .1, hz: 880, d: .11, v: .18, up: .006 }, { at: .1, hz: 1760, d: .05, v: .045 }],
    no:   [{ hz: 330, hz2: 300, d: .03, v: .32 }, { at: .11, hz: 262, hz2: 240, d: .045, v: .32 }],
  };
  /* dibuja la onda de un sonido; siempre sale igual */
  function wave(name, rate = 44100) {
    const hits = KIT[name]; if (!hits) return null;
    const len = Math.max(...hits.map(h => (h.at || 0) + (h.up || 0) + h.d * 7)), out = new Float32Array(Math.ceil(len * rate));
    hits.forEach(h => {
      const s0 = Math.round((h.at || 0) * rate), up = h.up || .0006; let ph = 0, seed = 7, lp = 0;
      for (let i = s0; i < out.length; i++) {
        const t = (i - s0) / rate, env = t < up ? t / up : Math.exp(-(t - up) / h.d); let x;
        if (h.noise) { seed = (seed * 16807) % 2147483647; lp += h.noise * (seed / 1073741823.5 - 1 - lp); x = lp; }
        else { const k = Math.min(1, t / (h.glide || h.d * 2)); ph += 2 * Math.PI * (h.hz + ((h.hz2 || h.hz) - h.hz) * k) / rate; x = Math.sin(ph); }
        out[i] += x * env * h.v;
      }
    });
    const end = Math.min(out.length, Math.round(.004 * rate)); for (let i = 0; i < end; i++) out[out.length - 1 - i] *= i / end;
    return out;
  }

  const enabled = () => !(G.Store && G.Store.s && G.Store.s.settings && G.Store.s.settings.sinSonido);
  let ctx = null, bufs = {}, rest = 0, lastAt = 0;
  function start() {
    const AC = G.AudioContext || G.webkitAudioContext; if (!AC) return null;
    if (ctx && ctx.state === 'closed') ctx = null;
    if (!ctx) { ctx = new AC({ latencyHint: 'interactive' }); bufs = {}; }
    return ctx;
  }
  function play(name, force) {
    if (!KIT[name] || (!force && !enabled()) || (G.Voice && G.Voice.speaking)) return false;
    try {
      try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) { /* iPhone antiguo */ }
      const c = start(); if (!c) return false;
      const go = () => {
        const w = bufs[name] || (bufs[name] = (() => { const d = wave(name, c.sampleRate), b = c.createBuffer(1, d.length, c.sampleRate); b.getChannelData(0).set(d); return b; })());
        const n = c.createBufferSource(); n.buffer = w; n.connect(c.destination); n.start();
      };
      const asked = Date.now(); lastAt = asked; api.last = name; api.count++;
      /* si el iPhone tarda en despertar el audio, mejor callar que sonar tarde */
      if (c.state === 'running') go(); else c.resume().then(() => { if (Date.now() - asked < 400) go(); }, () => {});
      clearTimeout(rest); rest = setTimeout(() => { if (ctx && ctx.state === 'running') ctx.suspend(); }, 20000);
      return true;
    } catch (e) { return false; }
  }
  const api = G.Sound = { KIT, wave, play, enabled, last: '', count: 0 };
  if (typeof document === 'undefined') return;

  /* qué suena al tocar cada cosa */
  const HIT = 'a[href],button,[data-act],[data-go],[onclick],label,summary,select,.tap';
  function kind(t) {
    const el = t.closest && t.closest(HIT); if (!el || el.closest('.fx-tick') || el.disabled || el.tagName === 'FORM') return '';
    if (el.closest('[data-sound=no]')) return '';
    if (el.matches('.sw')) return el.classList.contains('on') ? 'off' : 'on';
    if (el.matches('.cb-s')) return '';
    if (el.closest('.tab,.seg')) return 'tab';
    if (el.matches('.nav a,[data-close],[data-no],[data-x],[aria-label^=Cerrar],[aria-label^=Volver]') || /close\(\)/.test(el.getAttribute('onclick') || '')) return 'back';
    return 'tap';
  }
  document.addEventListener('click', e => { if (!e.isTrusted) return; const k = kind(e.target); if (k) play(k); }, true);
  document.addEventListener('submit', e => { const q = e.target.elements && e.target.elements.q; if (q && q.value.trim()) play('send'); }, true);
})(typeof window !== 'undefined' ? window : globalThis);
