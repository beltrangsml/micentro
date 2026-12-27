/* MiCentro · datos. Todo vive en el móvil (localStorage).
   Los agentes en la nube escribirán aquí mismo con Store.merge(). */
(function (G) {
  'use strict';
  const KEY = 'micentro:v1';
  const at = (days, h = 9, m = 0) => { const x = new Date(); x.setHours(h, m, 0, 0); x.setDate(x.getDate() + days); return x.toISOString(); };
  const id = () => Math.random().toString(36).slice(2, 10);

  function demo() {
    return {
      version: 1, demo: true, createdAt: new Date().toISOString(),
      settings: { briefing: true, avisos: true, bloques: true, faceId: true, briefingHour: '08:00' },
      connections: { gmail: false, canvas: false, bank: false, calendar: false },
      cloud: { repo: 'beltrangsml/micentro-datos', token: '' },
      agents: { mail: { on: false, last: null }, uni: { on: false, last: at(0, 9, 58) }, money: { on: false }, cal: { on: true } },

      mail: {
        unread: 14,
        urgent: [
          { id: 'm1', from: 'Laura Pérez', ini: 'LP', hue: ['#ff9a7a', '#e0566f'], subject: '¿Vienes el viernes?', preview: 'Necesito confirmarlo hoy para reservar la mesa.', time: '09:12', to: 'laura@ejemplo.com',
            draft: '¡Hola, Laura!\n\nSí, cuenta conmigo el viernes. ¿A qué hora quedamos? Si quieres, llevo el postre.\n\nUn abrazo' },
          { id: 'm2', from: 'Secretaría académica', ini: 'SA', hue: ['#7aa8ff', '#5a5fe0'], subject: 'Documentación pendiente', preview: 'Falta adjuntar el justificante de pago de la matrícula.', time: 'Ayer', to: 'secretaria@ejemplo.edu',
            draft: 'Buenos días:\n\nGracias por el aviso. Adjunto el justificante de pago de la matrícula. Si necesitan algo más, quedo a su disposición.\n\nUn saludo' },
        ],
        fyi: [
          { icon: 'cal', color: 'var(--cal)', id: 'demo-f1', title: 'Cambio de aula · Estadística', sub: 'Ya está en tu agenda' },
          { icon: 'doc', color: 'var(--fin)', id: 'demo-f2', title: 'Extracto de noviembre', sub: 'Banco' },
          { icon: 'bell', color: 'var(--uni)', id: 'demo-f3', title: 'Horario de Navidad de la biblioteca', sub: 'Universidad' },
        ],
        ignorable: 10,
      },

      subjects: [
        { id: 'est', name: 'Estadística', color: '#5ac8fa', progress: 64 },
        { id: 'mkt', name: 'Marketing', color: '#ff7ab8', progress: 80 },
        { id: 'eco', name: 'Economía', color: '#ffd60a', progress: 55 },
        { id: 'der', name: 'Derecho', color: '#bf5af2', progress: 91 },
      ],
      grades: [
        { id: 'est', ects: 6, from: 'guia', source: { title: 'Guía docente de Estadística', page: 'pág. 6' }, quote: 'Examen final 50%, prácticas 30%, parcial 20%', note: 'Hace falta un 5 en el examen final para hacer media.',
          parts: [{ id: 'ex', name: 'Examen final', weight: 50, min: 5 }, { id: 'pr', name: 'Prácticas', weight: 30, count: 3 }, { id: 'pa', name: 'Parcial', weight: 20 }],
          items: [{ id: 'g1', name: 'Práctica 1', grade: 7.5, part: 'pr' }, { id: 'g2', name: 'Práctica 2', grade: 8.2, part: 'pr' }, { id: 'g3', name: 'Parcial temas 1 a 4', grade: 6.4, part: 'pa' }] },
        { id: 'mkt', ects: 6, from: 'guia', source: { title: 'Guía docente de Marketing' }, parts: [{ id: 'ex', name: 'Examen final', weight: 40 }, { id: 'tr', name: 'Plan de marketing', weight: 40 }, { id: 'ex2', name: 'Exposición', weight: 20 }], items: [{ id: 'g4', name: 'Exposición', grade: 9, part: 'ex2' }] },
        { id: 'eco', ects: 6, from: 'guia', source: { title: 'Guía docente de Economía' }, parts: [{ id: 'ex', name: 'Examen final', weight: 70, min: 4 }, { id: 'co', name: 'Evaluación continua', weight: 30 }], items: [] },
      ],
      tasks: [
        { id: 't1', subject: 'mkt', title: 'Plan de segmentación de mercado', due: at(1, 23, 59), format: 'PDF · máx. 4 páginas · rúbrica de 10 puntos', tags: ['3 segmentos', 'Público objetivo', 'APA'], status: 'todo', icon: 'doc',
          result: { grade: 8.4, label: 'Notable alto',
            rubric: [['Análisis del mercado', 2.7, 3], ['Segmentación', 3.4, 4], ['Justificación', 1.6, 2], ['Formato y fuentes', 0.7, 1]],
            reqs: [['Analizar el mercado elegido', 'Pág. 1', true], ['3 segmentos con criterios', 'Pág. 2', true], ['Público objetivo justificado', 'Pág. 3', true], ['Máximo 4 páginas en PDF', '4 págs.', true], ['Fuentes en formato APA', '1 por completar', false]],
            done: 'Análisis del mercado de bebidas vegetales en España, tres perfiles de cliente con datos, matriz de atractivo y elección razonada del segmento principal.',
            file: { name: 'segmentacion.pdf', pages: 4, words: 1240 } } },
        { id: 't2', subject: 'eco', title: 'Presentación: inflación en la eurozona', due: at(3, 10, 0), format: 'Diapositivas · en grupo · 10 min', tags: ['Grupo de 4'], status: 'todo', icon: 'slides' },
        { id: 't3', subject: 'est', title: 'Ejercicios del tema 6', due: at(7, 23, 59), format: 'PDF · 12 ejercicios', tags: [], status: 'todo', icon: 'pen' },
      ],
      materials: [
        { id: 'n7', subject: 'est', title: 'Tema 7 · Contraste de hipótesis', kind: 'PDF', pages: 38, notes: true, isNew: true },
        { id: 'n5', subject: 'mkt', title: 'Tema 5 · Posicionamiento', kind: 'Diapositivas', pages: 42, notes: false, isNew: true },
        { id: 'n6', subject: 'est', title: 'Tema 6 · Intervalos de confianza', kind: 'PDF', pages: 31, notes: true },
      ],
      messages: [
        { id: 'c1', from: 'Prof. García', subject: 'mkt', text: 'Recordad que el plan debe incluir un público objetivo justificado con datos.', time: 'Hoy 08:40', unread: true },
        { id: 'c2', from: 'Grupo Economía', subject: 'eco', text: '¿Quién se encarga de las conclusiones? Yo puedo hacer la intro.', time: 'Ayer', unread: true },
      ],
      notes: [
        { id: 'demo-est', subject: 'est', title: 'Inferencia estadística', kind: 'temas', path: 'apuntes/demo-est.html', at: at(-1), instr: 'Con ejemplos y sin fórmulas', lang: 'es', temas: [
          { id: 't7', n: 7, title: 'Contraste de hipótesis', subs: [{ id: 's7-1', n: '7.1', title: 'La idea: un juicio con datos', page: 'págs. 2-5' }, { id: 's7-2', n: '7.2', title: 'Hipótesis nula y alternativa', page: 'págs. 6-9' }, { id: 's7-3', n: '7.3', title: 'Los dos errores posibles', page: 'págs. 10-14' }, { id: 's7-4', n: '7.4', title: 'El p-valor', page: 'págs. 15-21' }] }] },
      ],
      noteData: { 'demo-est': { mc: '{"known":{"s7-1":true,"s7-2":true}}' } }, cardState: {}, appChanges: [],
      cards: [
        { q: '¿Qué es el error de tipo I?', a: 'Rechazar H₀ cuando en realidad es cierta. Su probabilidad es α.', src: 'Apuntes, apartado 2 · PDF pág. 6', note: 'demo-est' },
        { q: '¿Qué es el error de tipo II?', a: 'No rechazar H₀ cuando es falsa. Su probabilidad es β.', src: 'Apuntes, apartado 2 · PDF pág. 7', note: 'demo-est' },
        { q: '¿Qué mide el p-valor?', a: 'La probabilidad de obtener un resultado igual o más extremo que el observado si H₀ fuera cierta.', src: 'Apuntes, apartado 4 · PDF pág. 15', note: 'demo-est' },
        { q: 'Si p = 0,02 y α = 0,05, ¿qué haces?', a: 'Rechazas H₀, porque p < α.', src: 'Apuntes, apartado 4 · PDF pág. 17', note: 'demo-est' },
        { q: '¿Qué es la potencia de un contraste?', a: '1 − β: la probabilidad de rechazar H₀ cuando es falsa.', src: 'Apuntes, apartado 2 · PDF pág. 9', note: 'demo-est' },
      ],
      study: { exam: 'est', topics: ['ok', 'ok', 'ok', 'ok', 'weak', 'ok', 'weak', 'new', 'new'],
        today: [{ icon: 'cards', title: 'Repaso con tarjetas', sub: 'Tema 7 · 20 tarjetas · 25 min', time: null, color: 'var(--uni)', go: '#/tarjetas' },
                { icon: 'doc', title: 'Leer apuntes · p-valor', sub: 'Apartado 4 · 45 min', time: '16:00', color: '#5ac8fa', go: '#/apuntes/n7' },
                { icon: 'pen', title: 'Test de examen', sub: '15 preguntas tipo examen · 30 min', time: '18:30', color: 'var(--fin)', go: '#/tarjetas' }] },

      events: [
        { id: 'e0', title: 'Clase particular · Pablo', type: 'personal', start: at(0, 19, 0), end: at(0, 20, 0), place: 'Inglés', source: 'manual' },
        { id: 'e1', title: 'Clase de Estadística', type: 'class', start: at(1, 9, 0), end: at(1, 11, 0), place: 'Aula 2.14', source: 'canvas' },
        { id: 'e2', title: 'Estudiar Marketing · 2 h', type: 'study', start: at(1, 12, 0), end: at(1, 14, 0), source: 'ai' },
        { id: 'e3', title: 'Clase particular · Lucía', type: 'personal', start: at(1, 18, 30), place: 'Matemáticas', source: 'manual' },
        { id: 'e4', title: 'Entrega · Plan de segmentación', type: 'deadline', start: at(1, 23, 59), place: 'Marketing · Canvas', source: 'canvas' },
        { id: 'e5', title: 'Presentación de Economía', type: 'talk', start: at(3, 10, 0), source: 'canvas' },
        { id: 'e6', title: 'Cena familiar', type: 'personal', start: at(5, 21, 0), source: 'gmail' },
        { id: 'e7', title: 'Examen de Estadística', type: 'exam', start: at(22, 9, 0), place: 'Aula 2.14', source: 'canvas' },
        { id: 'e8', title: 'Examen de Marketing', type: 'exam', start: at(29, 9, 0), source: 'gmail' },
        { id: 'e9', title: 'Examen de Economía', type: 'exam', start: at(33, 16, 0), source: 'canvas' },
      ],
      detected: [{ id: 'd1', title: 'Tutoría de TFG', start: at(25, 12, 0), from: 'Gmail' }],

      money: {
        bank: '', updated: at(0, 9, 0),
        balance: 2340.55, income: 900, spent: 512.4,
        history: [1952, 1938, 1960, 1921, 1990, 1984, 2042, 2030, 2016, 2088, 2070, 2120, 2105, 2160, 2150, 2210, 2196, 2240, 2228, 2290, 2275, 2340.55],
        budgets: [{ id: 'comida', name: 'Comida', color: '#ff9f0a', limit: 250, spent: 186 }, { id: 'ocio', name: 'Ocio', color: '#bf5af2', limit: 150, spent: 131 },
                  { id: 'transporte', name: 'Transporte', color: '#64d2ff', limit: 60, spent: 41.2 }, { id: 'otros', name: 'Otros', color: '#8e8e93', limit: 180, spent: 154.2 }],
        movements: [
          { id: id(), name: 'Mercadona', cat: 'comida', amount: -32.15, date: at(0, 12) },
          { id: id(), name: 'Bizum · Lucía (clases)', cat: 'ingreso', amount: 60, date: at(-1, 19) },
          { id: id(), name: 'Cine', cat: 'ocio', amount: -9.5, date: at(-1, 22) },
          { id: id(), name: 'Cafetería facultad', cat: 'comida', amount: -4.3, date: at(-2, 11) },
          { id: id(), name: 'Nómina', cat: 'ingreso', amount: 900, date: at(-5, 8) },
        ],
        /* Revisa los importes en la app: son una estimación. */
        subs: [
          { id: 's1', name: 'Claude', amount: 18.0, day: new Date(at(2)).getDate(), icon: 'spark', color: '#d97757' },
          { id: 's2', name: 'iCloud+', amount: 0.99, day: new Date(at(9)).getDate(), icon: 'cloud', color: '#5ac8fa' },
          { id: 's3', name: 'Abono transporte', amount: 20.0, day: 1, icon: 'train', color: '#30d158' },
        ],
        owed: [
          { id: 'o1', student: 'Lucía', subject: 'Matemáticas · 2º ESO', rate: 15, classes: [
            { id: id(), date: at(-12, 18), hours: 1, paid: true }, { id: id(), date: at(-8, 18), hours: 1, paid: false },
            { id: id(), date: at(-5, 18), hours: 1.5, paid: false }, { id: id(), date: at(-1, 18), hours: 1, paid: false }] },
          { id: 'o2', student: 'Pablo', subject: 'Inglés · 1º Bachillerato', rate: 18, classes: [
            { id: id(), date: at(-6, 17), hours: 1, paid: false }, { id: id(), date: at(-3, 17), hours: 1, paid: false }] },
        ],
        future: [
          { id: 'f1', name: 'Regalos de Reyes', amount: 80, date: at(14), cat: 'otros', done: false },
          { id: 'f2', name: 'Cena de Nochevieja', amount: 35, date: at(11), cat: 'ocio', done: false },
          { id: 'f3', name: 'Matrícula 2º cuatrimestre', amount: 420, date: at(42), cat: 'otros', done: false },
        ],
      },
    };
  }

  function empty() {
    const d = demo();
    d.demo = false;
    d.mail = { unread: 0, urgent: [], fyi: [], ignorable: 0 };
    d.clean = null; d.trash = []; d.contacts = [];
    d.notes = []; d.noteData = {}; d.cardState = {}; d.appChanges = []; d.chats = {};
    d.grades = []; d.gradeEdit = {}; d.gradeNews = []; d.subjects = []; d.tasks = []; d.materials = []; d.messages = []; d.cards = []; d.detected = [];
    d.study = { exam: null, topics: [], today: [] };
    d.events = [];
    d.agents.uni.last = null;
    Object.assign(d.money, { balance: 0, income: 0, spent: 0, history: [], movements: [], updated: null });
    d.money.budgets.forEach(b => (b.spent = 0));
    d.money.owed = []; d.money.future = [];
    return d;
  }

  let state;
  try { state = JSON.parse(localStorage.getItem(KEY)); } catch (e) { state = null; }
  if (!state || state.version !== 1) state = demo();
  if (G.Learn) G.Learn.init(state);
  if (!state.cloud || !('repo' in state.cloud)) state.cloud = { repo: 'beltrangsml/micentro-datos', token: '' };

  const subs = new Set();
  const Store = {
    get s() { return state; },
    save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} subs.forEach(f => f(state)); },
    update(fn) { fn(state); Store.save(); },
    on(f) { subs.add(f); },
    resetDemo() { const mem = state.memory; state = demo(); state.memory = mem; Store.save(); },
    roll() { if (!state.demo && G.Core && Core.rollMoney(state.money)) Store.save(); },
    startReal() { const keep = Object.assign({ cloud: state.cloud }, state.money), mem = state.memory; state = empty(); state.memory = mem; state.cloud = keep.cloud || state.cloud; state.money.subs = keep.subs; state.money.owed = keep.owed; state.money.future = keep.future; if (state.cloud.token) ['gmail', 'canvas', 'calendar'].forEach(k => (state.connections[k] = true)); Store.save(); },
    /* Los agentes en la nube devuelven un objeto parcial con la misma forma */
    merge(patch) { const deep = (a, b) => { for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k]) deep(a[k], b[k]); else a[k] = b[k]; } }; deep(state, patch); Store.save(); },
    /* copia de seguridad: todo menos el token de GitHub (ese no sale del iPhone) */
    export() { const c = JSON.parse(JSON.stringify(state)); if (c.cloud) c.cloud.token = ''; c.pending = []; c.savedAt = new Date().toISOString(); return JSON.stringify(c, null, 2); },
    import(text) {
      const d = JSON.parse(String(text).replace(/^\uFEFF/, '').trim());
      if (!d || d.version !== 1 || !d.money || !d.mail) throw new Error('No es una copia de MiCentro');
      const tok = state.cloud && state.cloud.token;
      if (!d.cloud || !('repo' in d.cloud)) d.cloud = { repo: 'beltrangsml/micentro-datos', token: '' };
      if (!d.cloud.token && tok) d.cloud.token = tok;
      d.pending = []; d.demo = false; delete d.savedAt;
      state = d; if (G.Learn) G.Learn.init(state); Store.save();
    },
    id,
  };
  G.Store = Store;
})(window);
