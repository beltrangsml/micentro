/* MiCentro · limpiar el correo y escribir correos nuevos */
(function (G) {
  'use strict';
  const { I, esc } = UI, C = Core, V = G.Views, A = G.Act, K = G.Clean;
  const S = () => Store.s;
  const n = (x, w = 'correo') => `${x} ${w}${x === 1 ? '' : 's'}`;
  const PICK = [['promo', 'Publicidad'], ['social', 'Social'], ['avisos', 'Notificaciones'], ['info', 'Informativos']];
  const pick = () => S().cleanPick || ['promo', 'social', 'avisos'];
  const searching = () => (S().pending || []).some(p => p.agent === 'limpiar');

  /* tarjeta en Correo */
  V.cleanCard = () => {
    const s = S(), c = K.count(s.clean), ig = s.mail.ignorable || 0;
    const sub = searching() ? 'Buscando lo que sobra…' : c ? `${n(c)} para revisar` : ig ? `${ig} de publicidad y avisos sin leer` : 'Publicidad, redes y avisos que no te importan';
    return `<a class="cd tap row one" href="#/limpiar"><span class="ico s" style="--c:var(--mail)">${searching() ? '<span class="spin"></span>' : I('trash', 17)}</span><div class="grow"><b>Limpiar el correo</b><span>${esc(sub)}</span></div><span class="ch">${I('chev', 15)}</span></a>`;
  };

  V.limpiar = () => {
    const s = S(), c = s.clean, total = K.count(c), sel = K.picked(c).length, P = pick();
    const jobs = (s.trash || []).filter(t => Date.now() - new Date(t.at) < 7 * 864e5);
    const line = t => t.undo ? 'Recuperándolos…' : t.state === 'wait' ? 'Moviéndolos a la papelera…' : t.state === 'back' ? 'Recuperados: vuelven a estar en tu bandeja' : t.state === 'fail' ? (t.unsure ? 'Sin respuesta. Mira la papelera de Gmail' : 'No se han podido borrar') : `En la papelera desde ${C.relDay(t.at).toLowerCase()} ${C.hhmm(t.at)}${t.failed ? ` · ${t.failed} no se ${t.failed === 1 ? 'pudo' : 'pudieron'}` : ''}`;
    return `<div class="view sub${sel ? ' has-cta' : ''}">${V.nav('Correo', '#/correo', '', '', 'var(--mail)')}
      <h1 class="lt">Limpiar el correo</h1>
      ${searching() ? `<div class="cd ok wait"><span class="spin"></span><div><b>Buscando lo que sobra</b><span>Tarda uno o dos minutos. Puedes salir: te aviso.</span></div></div>`
        : total ? `<p class="note" style="text-align:left;margin:8px 4px 0">Toca lo que quieras <b>salvar</b>. Lo marcado irá a la papelera de Gmail.</p>
          ${c.groups.map(g => { const on = g.items.some(i => !i.off); return `<div class="sec" data-key="s-${g.key}">${esc(K.NAMES[g.key])}<button data-act="cleanGroup" data-k="${g.key}">${on ? 'Salvar todos' : 'Marcar todos'}</button></div>
          <div class="cd list" data-key="l-${g.key}">${g.items.map(i => `<button class="li tap ck${i.off ? '' : ' on'}" role="checkbox" aria-checked="${!i.off}" data-act="cleanTap" data-k="${esc(i.k)}" data-key="${esc(i.k)}"><span class="ckb">${I('check', 14, 3)}</span><div class="t"><b>${esc(i.from)}</b><span>${esc(i.subject || i.email)}</span>${i.ojo ? `<span class="bad">${esc(i.ojo)}</span>` : ''}</div>${i.ids.length > 1 ? `<span class="pill">${i.ids.length}</span>` : ''}</button>`).join('')}</div>`; }).join('')}
          ${c.kept ? `<p class="note">He dejado fuera ${n(c.kept)} que podrían importarte</p>` : ''}`
        : c ? `<div class="cd ok">${I('check', 20)}<div><b>${c.more ? 'Hecho. Aún quedan más' : 'Nada más que limpiar'}</b><span>${c.more ? 'Busca otra vez para seguir' : c.kept ? `He dejado ${n(c.kept)} que podrían importarte` : 'Tu bandeja está limpia'}</span></div></div>` : ''}
      ${jobs.length ? `<div class="sec">Lo último</div><div class="cd list">${jobs.map(t => `<div class="li" data-key="t${esc(t.at)}"><span class="ico s" style="--c:${t.state === 'fail' ? 'var(--red)' : 'var(--g)'}">${t.state === 'wait' || t.undo ? '<span class="spin"></span>' : I(t.state === 'back' ? 'repeat' : 'trash', 16)}</span><div class="t"><b>${n(t.n || t.failed || 0)}</b><span style="white-space:normal">${esc(line(t))}</span></div>${t.state === 'ok' && !t.undo ? `<button class="btn sm" data-act="cleanUndo" data-at="${esc(t.at)}">Deshacer</button>` : ''}</div>`).join('')}</div>` : ''}
      ${searching() ? '' : `<div class="sec">${c ? 'Buscar otra vez' : 'Qué busco'}</div>
        <div class="cd"><div class="row wrap">${PICK.map(([k, l]) => `<button class="chip${P.includes(k) ? ' on' : ''}" aria-pressed="${P.includes(k)}" data-act="cleanPick" data-k="${k}">${l}</button>`).join('')}</div>
        <button class="btn full" style="margin-top:14px" data-act="cleanFind" ${P.length ? '' : 'disabled'}>${I('search', 18)}Buscar lo que sobra</button></div>
        <p class="note">Nunca propongo personas, profesores, bancos ni facturas. En la papelera, Gmail los guarda 30 días.</p>`}
      ${sel && !searching() ? `<div class="cta"><button class="btn full" style="background:var(--mail);color:#fff" data-act="cleanGo">${I('trash', 18)}Borrar ${n(sel)}</button></div>` : ''}
    </div>`;
  };
  A.cleanPick = el => { const k = el.dataset.k, p = pick(); Store.update(s => (s.cleanPick = p.includes(k) ? p.filter(x => x !== k) : p.concat(k))); App.render(); };
  A.cleanTap = el => { Store.update(s => K.toggle(s.clean, el.dataset.k)); App.render(); };
  A.cleanGroup = el => { Store.update(s => K.toggleGroup(s.clean, el.dataset.k)); App.render(); };
  A.cleanFind = async () => {
    if (searching() || !pick().length) return;
    if (!S().demo && !G.Cloud.ready()) return V.connectSheet('gmail');
    if (S().demo) { await UI.runSteps('Limpiar el correo', 'var(--mail)', ['Mirando tu bandeja', 'Agrupando por remitente', 'Apartando lo importante'], 'Demostración'); Store.update(s => (s.clean = K.norm(DEMO(pick())))); return App.render(); }
    try { await G.Cloud.request('limpiar', { groups: pick() }); } catch (e) { return UI.toast('No llego a la nube. Prueba en un rato', 'x', 'var(--red)'); }
    App.render();
  };
  const DEMO = P => ({ kept: 3, groups: [
    { key: 'promo', items: [{ from: 'Tienda de ropa', email: 'hola@tienda.ejemplo', subject: 'Últimas horas: 30% en todo', ids: ['demo-p1', 'demo-p2', 'demo-p3'] }, { from: 'Comida a domicilio', email: 'ofertas@comida.ejemplo', subject: 'Tu cena, a mitad de precio', ids: ['demo-p4', 'demo-p5'] }] },
    { key: 'social', items: [{ from: 'Red social', email: 'aviso@red.ejemplo', subject: 'Tienes 4 publicaciones nuevas', ids: ['demo-s1', 'demo-s2'] }] },
    { key: 'avisos', items: [{ from: 'Alertas de empleo', email: 'empleo@alertas.ejemplo', subject: '12 ofertas nuevas para ti', ids: ['demo-a1', 'demo-a2'] }] },
    { key: 'info', items: [{ from: 'Boletín semanal', email: 'boletin@ejemplo.es', subject: 'Lo más leído de la semana', ids: ['demo-i1'] }] },
  ].filter(g => P.includes(g.key)) });

  /* papelera: siempre con tu confirmación */
  async function trash(ids, title, sub) {
    if (!ids.length) return false;
    if (!S().demo && !G.Cloud.ready()) { V.connectSheet('gmail'); return false; }
    if (!(await UI.confirmSheet({ icon: 'trash', color: 'var(--mail)', title, sub, note: 'Van a la papelera de Gmail. Puedes recuperarlos 30 días', ok: 'Mover a la papelera', danger: true }))) return false;
    let job; try { job = await G.Cloud.action('mail.trash', { ids }); } catch (e) { UI.toast('No llego a la nube. No se ha borrado nada', 'x', 'var(--red)'); return false; }
    Store.update(s => K.take(s, ids, job || ''));
    UI.toast(job ? 'Moviendo a la papelera…' : 'A la papelera (demostración)', 'trash', 'var(--mail)');
    App.render();
    return true;
  }
  A.cleanGo = async () => {
    const c = S().clean, ids = K.picked(c), saved = K.items(c).filter(i => i.off && !i.ojo && i.email), who = [...new Set(K.items(c).filter(i => !i.off).map(i => i.from))];
    const ok = await trash(ids, `¿Borro ${n(ids.length)}?`, `De ${who.slice(0, 3).join(', ')}${who.length > 3 ? ` y ${who.length - 3} más` : ''}`);
    /* lo que salvas ya no se vuelve a proponer (se puede olvidar en Memoria) */
    if (ok && saved.length) { Store.update(s => { saved.forEach(i => Learn.keepSender(s, i)); s.clean.groups = s.clean.groups.map(g => ({ key: g.key, items: g.items.filter(i => !saved.some(x => x.k === i.k)) })).filter(g => g.items.length); }); App.render(); }
  };
  A.cleanUndo = async el => {
    const t = (S().trash || []).find(x => x.at === el.dataset.at); if (!t || t.undo || t.state !== 'ok') return;
    let job; try { job = await G.Cloud.action('mail.untrash', { ids: t.ids }); } catch (e) { return UI.toast('No llego a la nube. Prueba en un rato', 'x', 'var(--red)'); }
    Store.update(s => { const x = s.trash.find(y => y.at === t.at); x.undo = job || 'demo'; if (!job) K.result(s, 'demo', { ok: true }); });
    App.render();
  };
  A.mailTrash = el => { const m = S().mail, x = m.urgent.concat(m.fyi).find(y => (y.id || y.title) === el.dataset.id); if (!x) return; if (!K.tid(x)) return UI.toast('Actualiza el correo y prueba otra vez', 'refresh', 'var(--g)'); return trash([K.tid(x)], '¿Borro este correo?', x.subject || x.title); };
  /* propuesta que llega por el chat */
  A.chatClean = el => {
    const m = ((S().chats || {}).mail || []).find(x => x.id === el.dataset.id); if (!m || !m.clean) return;
    Store.update(s => { const gone = new Set((s.trash || []).filter(t => t.state !== 'back' && t.state !== 'fail').flatMap(t => t.ids)), c = JSON.parse(JSON.stringify(m.clean)); c.groups.forEach(g => g.items.forEach(i => (i.ids = i.ids.filter(x => !gone.has(x))))); s.clean = K.norm(c); });
    location.hash = '#/limpiar';
  };

  /* ---------- escribir ---------- */
  /* único camino para enviar: comprueba direcciones, enseña el correo entero y pide confirmación */
  V.sendMail = async d => {
    const a = K.addresses(d.to);
    if (!a.list.length) { UI.toast('Falta el destinatario', 'x', 'var(--red)'); return false; }
    if (a.bad.length) { UI.toast(`«${a.bad[0]}» no es una dirección de correo`, 'x', 'var(--red)'); return false; }
    if (!String(d.body || '').trim()) { UI.toast('El mensaje está vacío', 'x', 'var(--red)'); return false; }
    UI.close(); await new Promise(r => setTimeout(r, 380));
    const to = a.list.join(', ');
    if (!(await UI.confirmSheet({ title: '¿Envío este correo?', sub: `A ${to} · ${d.subject ? '«' + d.subject + '»' : 'sin asunto'}`, quote: d.body, note: 'Sale desde tu Gmail al pulsar Enviar', ok: 'Enviar ahora' }))) { UI.toast('No se ha enviado', 'x', 'var(--g)'); return false; }
    let sent; try { sent = await G.Cloud.action('mail.send', { to, subject: d.subject || '', body: d.body, threadId: d.threadId || '' }); }
    catch (e) { UI.toast('No llego a la nube. No se ha enviado', 'x', 'var(--red)'); return false; }
    Store.update(s => (s.contacts = [...new Set(a.list.concat(s.contacts || []))].slice(0, 12)));
    UI.toast(sent ? 'Enviando desde tu Gmail…' : 'Enviado (demostración)');
    return true;
  };
  let keep = { to: '', subject: '', body: '' };   // si cierras sin querer, no pierdes lo escrito
  A.compose = () => {
    if (!S().demo && !G.Cloud.ready()) return V.connectSheet('gmail');
    const people = [...new Set((S().contacts || []).concat(S().mail.urgent.map(x => x.to)).filter(x => x && !K.addresses(x).bad.length))].slice(0, 8);
    const { el: sh } = UI.sheet(`<div class="sh-h"><span class="ico" style="--c:var(--mail);width:46px;height:46px;border-radius:14px">${I('edit', 21)}</span><div><b>Correo nuevo</b><span class="mu sm">Sale desde tu Gmail</span></div></div>
      <label class="field"><span>Para</span><input name="to" type="email" multiple inputmode="email" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="nombre@correo.com" value="${esc(keep.to)}"></label>
      ${people.length ? `<div class="chips" style="margin:-4px 0 12px;padding:0">${people.map(p => `<button type="button" class="chip" data-p="${esc(p)}"><span class="nm">${esc(p)}</span></button>`).join('')}</div>` : ''}
      <label class="field"><span>Asunto</span><input name="sub" value="${esc(keep.subject)}"></label>
      <label class="field"><span>Mensaje</span><textarea name="body">${esc(keep.body)}</textarea></label>
      <button class="btn full" style="background:var(--mail);color:#fff" data-k="send">${I('send', 18)}Revisar y enviar</button>
      <button class="btn full" style="margin-top:10px;height:48px;font-size:15px" data-k="ai">${I('spark', 16)}Que lo escriba la IA</button>`);
    const f = k => sh.querySelector(`[name=${k}]`), read = () => (keep = { to: f('to').value, subject: f('sub').value, body: f('body').value });
    sh.addEventListener('input', read);
    sh.querySelectorAll('[data-p]').forEach(b => (b.onclick = () => { const v = K.addresses(f('to').value).list; if (!v.includes(b.dataset.p)) v.push(b.dataset.p); f('to').value = v.join(', '); read(); }));
    sh.querySelector('[data-k=send]').onclick = async () => { read(); if (await V.sendMail(keep)) keep = { to: '', subject: '', body: '' }; };
    sh.querySelector('[data-k=ai]').onclick = () => { read(); UI.close(); V.askChat('mail', `Escribe un correo a ${keep.to.trim() || '[nombre o dirección]'}${keep.subject ? ` sobre «${keep.subject}»` : ''}: ${keep.body}`); };
  };
})(window);
