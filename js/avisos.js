/* MiCentro · avisos en el iPhone (Web Push).
   Al activarlos, el iPhone da una dirección de entrega y se guarda en tu buzón privado (avisos/iphone.json).
   Los envía el propio buzón (GitHub Actions), cifrados: solo este iPhone puede leerlos. Aquí no hay ninguna clave privada. */
(function (G) {
  'use strict';
  const { I, esc } = UI, V = G.Views, A = G.Act, S = () => Store.s;
  const KEY = 'BPXBKHSUQcIXPmlX-VPqCPorEqWznzeg21zOQVhNR83Rk-AsNl0_jg6kZuz9_5RFt4bK7MqrUEj9UWB_32kqxaU', FILE = 'avisos/iphone.json';
  const TIPOS = [['entregas', 'Entregas y exámenes', 'La tarde de antes, y cuando quedan unas tres horas para cerrar una entrega'], ['notas', 'Notas nuevas', 'En cuanto la nube las lee en Canvas'], ['respuestas', 'Respuestas de la IA', 'Un trabajo, unos apuntes o un chat que ya está listo'], ['manana', 'Resumen de la mañana', 'Lo importante del día, sobre las 7:45']];
  const cfg = () => S().avisos || {};
  const tipos = () => Object.assign({ entregas: true, notas: true, respuestas: true, manana: true }, cfg().tipos);
  /* el iPhone solo deja avisar a la app abierta desde su icono, no a una pestaña de Safari */
  const tab = () => /iP(hone|ad|od)/.test(navigator.userAgent) && !(navigator.standalone || G.matchMedia('(display-mode: standalone)').matches);
  const can = () => !tab() && 'serviceWorker' in navigator && 'PushManager' in G && 'Notification' in G;
  const state = () => !Cloud.ready() ? 'nube' : !can() ? 'icono' : Notification.permission === 'denied' ? 'bloqueado' : cfg().on && Notification.permission === 'granted' ? 'on' : 'off';
  const bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const withTime = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('tarde')), ms))]);
  let busy = false;

  async function subscribe() {
    const reg = await withTime(navigator.serviceWorker.ready, 12000);
    return (await reg.pushManager.getSubscription()) || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(KEY) });
  }
  /* deja en el buzón la dirección de este iPhone y lo que quieres recibir */
  async function save(sub, prueba) {
    const j = sub.toJSON(), d = { sub: { endpoint: j.endpoint, keys: j.keys }, tipos: tipos(), prueba: prueba || cfg().prueba || '' };
    await Cloud.putJson(FILE, d);
    Store.update(s => { s.avisos = Object.assign({}, s.avisos, { on: true, tipos: d.tipos, prueba: d.prueba, dir: j.endpoint.slice(-24) }); });
  }
  const fail = e => UI.toast(e && e.status === 401 ? 'El token de GitHub ya no vale. Revísalo en Ajustes → Nube' : 'No he podido activarlos. Prueba otra vez en un momento', 'x', 'var(--red)');

  A.avisosOn = async () => {
    if (busy) return; busy = true;
    try {
      const p = await Notification.requestPermission();   // tiene que ser lo primero tras tu toque
      if (p === 'granted') { App.render(); await save(await subscribe(), new Date().toISOString()); UI.toast('Activados. En un minuto te llega el primero'); }
    } catch (e) { fail(e); }
    busy = false; App.render();
  };
  A.avisosOff = async () => {
    if (busy) return;
    if (!(await UI.confirmSheet({ icon: 'bell', color: 'var(--uni)', title: '¿Quitar los avisos?', sub: 'Este iPhone deja de recibirlos. Puedes activarlos otra vez cuando quieras.', ok: 'Quitar avisos' }))) return;
    busy = true;
    try {
      await Cloud.putJson(FILE, { sub: null });
      try { const s = await (await withTime(navigator.serviceWorker.ready, 5000)).pushManager.getSubscription(); if (s) await s.unsubscribe(); } catch (e) {}
      Store.update(s => { s.avisos = { on: false, tipos: tipos(), visto: true }; }); UI.toast('Avisos quitados');
    } catch (e) { UI.toast('No he podido quitarlos. Prueba otra vez', 'x', 'var(--red)'); }
    busy = false; App.render();
  };
  let wait = null;
  A.avisoTipo = el => {
    const k = el.dataset.k, t = tipos(); t[k] = !t[k]; Store.update(s => { s.avisos = Object.assign({}, s.avisos, { tipos: t }); }); App.render();
    if (state() !== 'on') return;
    clearTimeout(wait); wait = setTimeout(async () => { try { await save(await subscribe()); } catch (e) { UI.toast('No he podido guardar el cambio. Vuelve a tocarlo', 'x', 'var(--red)'); } }, 1200);
  };
  A.avisoPrueba = async () => {
    if (busy) return; busy = true; App.render();
    try { await save(await subscribe(), new Date().toISOString()); UI.toast('Pedido. Bloquea el iPhone y espera un minuto'); } catch (e) { fail(e); }
    busy = false; App.render();
  };

  const TXT = {
    nube: ['cloud', 'Primero conecta tu nube', 'Los avisos salen de tu buzón privado. Pega tu token y vuelve aquí.', '<a class="btn full pri" href="#/nube">Ir a la nube</a>'],
    icono: ['share', 'Abre MiCentro desde su icono', 'El iPhone solo deja avisar a las apps de la pantalla de inicio. En Safari: Compartir, Añadir a pantalla de inicio. Hace falta iOS 16.4 o posterior.', ''],
    bloqueado: ['lock', 'El iPhone los tiene bloqueados', 'Ve a Ajustes del iPhone, Notificaciones, MiCentro, y activa Permitir notificaciones.', ''],
    off: ['bell', 'Entérate sin abrir la app', 'El iPhone te pedirá permiso. Elige Permitir.', '<button class="btn full pri" data-act="avisosOn">Activar avisos</button>'],
  };
  V.avisos = () => {
    const st = state(), t = tipos(), x = TXT[st];
    if (!cfg().visto) setTimeout(() => Store.update(s => { s.avisos = Object.assign({}, s.avisos, { visto: true }); }), 0);
    return `<div class="view sub">${V.nav('Ajustes', '#/ajustes', '')}
      <h1 class="lt">Avisos</h1>
      ${x ? `<div class="cd av-c"><span class="bdg">${I(x[0], 20)}</span><b>${x[1]}</b><p>${x[2]}</p>${x[3]}</div>` : `<div class="cd av-c on"><span class="bdg">${I('bell', 20)}</span><b>Avisos activados</b><p>Llegan con la app cerrada y el iPhone bloqueado.</p><button class="btn full" data-act="avisoPrueba"${busy ? ' disabled' : ''}>Enviarme uno de prueba</button></div>`}
      <div class="kick" style="margin:34px 0 4px">Qué quieres recibir</div>
      <div class="cd list">${TIPOS.map(([k, n, d]) => `<div class="li"><div class="t"><b style="font-weight:500">${n}</b><span class="l2">${d}</span></div><button class="sw ${t[k] ? 'on' : ''}" role="switch" aria-checked="${t[k]}" style="--c:var(--uni)" data-act="avisoTipo" data-k="${k}" aria-label="${n}"></button></div>`).join('')}</div>
      <p class="mu sm" style="margin:14px 4px 0;line-height:1.5">Correo y Canvas se leen cada mañana a las 7:30 y cuando tocas actualizar: lo que llegue entre medias se avisa en la siguiente lectura. Las entregas se revisan cada hora, de 8 a 23.</p>
      ${st === 'on' ? '<button class="btn full" style="margin-top:22px" data-act="avisosOff">Quitar los avisos</button>' : ''}
    </div>`;
  };

  /* al abrir: si el iPhone ha cambiado la dirección de entrega, se actualiza sola */
  async function refresh() {
    try { if (navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {}); } catch (e) {}
    if (state() !== 'on') return;
    try { const sub = await subscribe(); if (sub.endpoint.slice(-24) !== cfg().dir) await save(sub); } catch (e) {}
  }
  function start() {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.addEventListener('message', e => {
      const d = e.data || {};
      if (d.mc === 'ir' && /^#\/[\w/.-]*$/.test(d.u || '')) location.hash = d.u;
      if (d.mc === 'ir' || d.mc === 'aviso') { Cloud.check().catch(() => {}); Cloud.sync(); }
    });
    refresh(); document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  }
  G.Avisos = { state, start, tipos, TIPOS, offer: () => state() === 'off' && !cfg().visto };
})(window);
