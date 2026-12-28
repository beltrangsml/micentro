/* MiCentro · la voz en pantalla: luz alrededor mientras habla, lo que va diciendo, elegir voz y bajarla. */
(function (G) {
  'use strict';
  const { I, esc } = UI, V = G.Views, A = G.Act, S = () => Store.s, H = Voice;
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- mientras habla ---------- */
  let box = null, glow = null, cur = null, raf = 0, lev = 0;
  function show(t) {
    if (!box) {
      glow = document.createElement('div'); glow.className = 'vox-g'; glow.setAttribute('aria-hidden', 'true'); glow.innerHTML = '<i></i>';
      box = document.createElement('div'); box.className = 'vox'; box.setAttribute('role', 'region'); box.setAttribute('aria-label', 'MiCentro está hablando');
      box.innerHTML = `<button class="vox-w" data-v="pausa" aria-label="Pausar o seguir">${'<i></i>'.repeat(5)}</button><p></p><button class="vox-x" data-v="fin" aria-label="Callar">${I('x', 17, 2.2)}</button>`;
      box.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; e.stopPropagation(); b.dataset.v === 'fin' ? H.stop() : H.pause(); });
      document.body.append(glow, box); void box.offsetWidth;
    }
    box.classList.add('on'); glow.classList.add('on'); document.body.classList.add('hablando'); text(t);
  }
  const text = t => { const p = box && box.querySelector('p'); if (!p || p.textContent === t) return; p.textContent = t; FX.play(p, [{ opacity: 0, transform: 'translateY(7px)' }, { opacity: 1, transform: 'none' }], 260); };
  function hide() { cancelAnimationFrame(raf); raf = 0; cur = null; lev = 0; if (!box) return; const b = box, g = glow; box = glow = null; b.classList.remove('on'); g.classList.remove('on'); document.body.classList.remove('hablando'); setTimeout(() => { b.remove(); g.remove(); }, 420); }
  /* la luz y las barras siguen el volumen real de la voz */
  function beat() {
    raf = requestAnimationFrame(beat); if (!box) return;
    let v = 0; if (cur && cur.env) { v = box.classList.contains('pausa') ? 0 : cur.env[Math.floor(cur.at() * 30)] || 0; } else if (cur) v = .35 + .3 * Math.sin(performance.now() / 130) * Math.sin(performance.now() / 310);
    lev += (v - lev) * .28; glow.style.opacity = (.42 + lev * .58).toFixed(3);
    const b = box.querySelectorAll('.vox-w i'), t = performance.now() / 160; for (let i = 0; i < 5; i++) b[i].style.transform = `scaleY(${(.2 + lev * (.55 + .45 * Math.sin(t + i * 1.9)) * [.7, 1, .85, 1, .7][i] * 1.05).toFixed(3)})`;
  }
  H.on((k, d) => {
    if (k === 'empieza') { show(d.voice && d.voice.own ? 'Un momento…' : d.text); box.classList.add('carga'); if (!raf && !calm()) beat(); }
    else if (k === 'frase') { cur = d; if (box) { box.classList.remove('carga', 'pausa'); text(d.text); } }
    else if (k === 'pausa') box && box.classList.toggle('pausa', d);
    else if (k === 'fin') hide();
    else if (k === 'error') UI.toast('No he podido hablar. Cierra la app, ábrela y prueba otra vez', 'x', 'var(--red)');
  });
  /* al ir a tocar «Escuchar», la voz ya se va preparando */
  addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('[data-act=speakBrief],[data-act=hear],[data-act=voicePick]')) H.warm(); }, { passive: true });

  /* si ya usas la voz, al abrir la app se va preparando sola */
  H.on(k => { if (k === 'frase' && !S().vozUsada) Store.update(s => (s.vozUsada = 1)); });
  setTimeout(() => { if (S().vozUsada && !document.hidden) H.warm(); }, 3500);

  /* ---------- escuchar una respuesta de la IA ---------- */
  A.hear = el => { if (H.speaking) return H.stop(); const m = ((S().chats || {})[el.dataset.s] || []).find(x => x.ai && x.id === el.dataset.id); if (!m) return; if (!H.can()) return voiceSheet(); H.say(m.text, { title: 'Respuesta de la IA' }); };

  /* ---------- bajar la voz ---------- */
  const card = v => `<button class="voz-c" data-demo="${v.voiceURI}"><span class="voz-o">${'<i></i>'.repeat(5)}</span><b>${v.name}</b><span>${v.sub}</span></button>`;
  async function get(btn, then) {
    const lab = btn.innerHTML; btn.disabled = true; btn.classList.add('voz-b');
    try {
      await H.install(p => { btn.style.setProperty('--p', p.toFixed(3)); btn.innerHTML = `<span>${p < 1 ? `Bajando la voz · ${Math.round(p * 100)} %` : 'Lista'}</span>`; });
      Sound.play('done'); then && then();
    } catch (e) { btn.innerHTML = lab; btn.disabled = false; btn.classList.remove('voz-b'); UI.toast(/voz|descarga|sitio|navegador/i.test(e.message) ? e.message : 'No he podido bajarla. Mira tu conexión y prueba otra vez', 'x', 'var(--red)'); }
  }
  const hello = () => H.say(`Hola. Soy ${H.current().name}, la voz de MiCentro. Desde hoy te cuento yo el día.`, { title: 'MiCentro' });
  function voiceSheet() {
    let pick = 'mc:lucia';
    const { el } = UI.sheet(`<div class="sh-h"><div><b>Tu voz nueva</b><span class="mu sm">Natural, de España y sin internet</span></div></div>
      <div class="voz-r">${H.OWN.map(card).join('')}</div>
      <p class="mu sm" style="margin:0 2px 16px;line-height:1.5">Toca para oírlas y elige una. Se baja una sola vez (${H.MB} MB, mejor con wifi) y se queda en tu iPhone: lo que te lee no sale de él.</p>
      <button class="btn full pri" data-k="ok">${I('down', 18)}Bajar la voz</button>
      <button class="btn full" data-k="no" style="margin-top:10px;height:48px;font-size:15.5px">Ahora no</button>`, { onClose: () => { if (H.speaking && H.state !== 'lista') H.stop(); } });
    const mark = () => el.querySelectorAll('[data-demo]').forEach(b => { const on = b.dataset.demo === pick; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    mark(); el.querySelectorAll('[data-demo]').forEach(b => { b.dataset.sound = 'no'; b.onclick = () => { pick = b.dataset.demo; mark(); H.sample(H.OWN.find(v => v.voiceURI === pick)); }; });
    el.querySelector('[data-k=no]').onclick = () => UI.close();
    const ok = el.querySelector('[data-k=ok]'); let ready = false;
    ok.onclick = () => { if (ready) { UI.close(); return hello(); } H.stop(); get(ok, () => { Store.update(s => (s.settings.voice = pick)); ready = true; ok.disabled = false; ok.classList.remove('voz-b'); ok.innerHTML = `${I('play', 17)}Escucharla`; const no = el.querySelector('[data-k=no]'); if (no) no.textContent = 'Listo'; App.render(); }); };
  }
  V.voiceSheet = voiceSheet;

  /* ---------- elegir voz (Ajustes) ---------- */
  const SAMPLE = 'Hola. Mañana entregas el plan de segmentación de Marketing, y te deben 105,50 € de las clases. ¡A por ello!';
  A.voicePick = async () => {
    await H.check(); if (H.state !== 'lista' && H.able()) return voiceSheet();
    const L = H.list().slice(0, 12), rate = S().settings.voiceRate || 1;
    const row = v => `<div class="li tap" data-uri="${esc(v.voiceURI)}" data-sound="no"><div class="t"><b style="font-weight:500">${esc(H.label(v))}</b><span>${v.own ? v.sub : H.quality(v) + ' · ' + esc(v.lang)}</span></div><span data-ck></span></div>`;
    const own = L.filter(v => v.own), sys = L.filter(v => !v.own);
    const { el } = UI.sheet(`<div class="sh-h"><span class="ico" style="--c:var(--uni);width:46px;height:46px;border-radius:14px">${I('head', 21)}</span><div><b>Voz de MiCentro</b><span class="mu sm">Toca una para oírla y elegirla</span></div></div>
      ${own.length ? `<div class="cd list">${own.map(row).join('')}</div>` : ''}
      ${sys.length ? `<div class="kick" style="margin:20px 0 4px">Del iPhone</div><div class="cd list">${sys.map(row).join('')}</div>` : ''}
      <div class="kick" style="margin:22px 0 8px">Velocidad</div>
      <div class="seg">${[[.9, 'Pausada'], [1, 'Normal'], [1.12, 'Ágil']].map(([r, n]) => `<button class="${Math.abs(rate - r) < .04 ? 'on' : ''}" data-rate="${r}">${n}</button>`).join('')}</div>
      ${own.length ? `<button class="btn full" style="margin-top:18px;height:48px;font-size:15.5px;color:var(--red2)" data-k="del">${I('trash', 16)}Quitar la voz del iPhone</button>` : ''}`, { onClose: () => H.stop() });
    const mark = () => { const c = H.current(); el.querySelectorAll('[data-uri]').forEach(r => { const on = c && c.voiceURI === r.dataset.uri; r.querySelector('[data-ck]').innerHTML = `<span style="color:var(${on ? '--fin' : '--g'})">${I(on ? 'check' : 'play', on ? 18 : 15)}</span>`; }); }; mark();
    el.querySelectorAll('[data-uri]').forEach(r => r.onclick = () => { const v = L.find(x => x.voiceURI === r.dataset.uri); Store.update(s => (s.settings.voice = v.voiceURI)); mark(); App.render(); H.say(SAMPLE, { voice: v }); });
    el.querySelectorAll('[data-rate]').forEach(b => b.onclick = () => { Store.update(s => (s.settings.voiceRate = +b.dataset.rate)); el.querySelectorAll('[data-rate]').forEach(x => x.classList.toggle('on', x === b)); H.say(SAMPLE); });
    const del = el.querySelector('[data-k=del]'); if (del) del.onclick = async () => { UI.close(); await new Promise(r => setTimeout(r, 380)); if (!(await UI.confirmSheet({ icon: 'trash', color: 'var(--g)', title: '¿Quitar la voz?', sub: `Libera ${H.MB} MB. Puedes volver a bajarla cuando quieras`, ok: 'Quitar', danger: true }))) return; await H.remove(); UI.toast('Voz quitada', 'trash', 'var(--g)'); App.render(); };
  };

  /* la primera vez se ofrece sola, sin insistir */
  setTimeout(async () => {
    if (!H.able() || await H.check() || S().vozVista || document.querySelector('.sheet') || document.hidden || !/^#\/(panel|)$/.test(location.hash || '#/')) return;
    Store.update(s => (s.vozVista = 1)); voiceSheet();
  }, 2600);
  H.check().then(ok => { const r = () => G.App && G.App.render && G.App.render(); if (ok) document.readyState === 'complete' ? r() : addEventListener('load', r); });
})(window);
