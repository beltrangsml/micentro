/* MiCentro · chat de IA (en las cinco pestañas) con fotos y archivos, que además cambia tus datos (ops.js),
   y documentos de la IA (Word, PowerPoint, Excel, PDF): vista previa y abrir el archivo real. */
(function (G) {
  'use strict';
  const { I, esc } = UI, C = Core, V = G.Views, A = G.Act;
  const S = () => Store.s;
  const SEC = { mail: { busy: 'Mirando tu correo…', agent: 'correo', color: 'var(--mail)', name: 'Correo' }, uni: { busy: 'Leyendo tus archivos…', agent: 'uni', color: 'var(--uni)', name: 'Uni' }, cal: { busy: 'Mirando tu agenda…', agent: 'agenda', color: 'var(--cal)', name: 'Agenda' }, money: { busy: 'Mirando tus cuentas…', agent: 'dinero', name: 'Dinero' }, home: { busy: 'Pensando…', agent: 'asistente', name: 'Inicio' } };
  const att = { mail: [], uni: [], cal: [], money: [], home: [] };   // adjuntos elegidos y aún no enviados (solo en memoria)
  const MAX = 15 * 1024 * 1024;

  /* ---------- documentos ---------- */
  const KIND = { docx: ['W', '#2b579a', 'Word'], pptx: ['P', '#d24726', 'PowerPoint'], xlsx: ['X', '#217346', 'Excel'], pdf: ['PDF', '#e5252a', 'PDF'], html: ['Web', '#8b7bff', 'Documento'] };
  const kindOf = f => (f && (f.kind || (f.path || f.name || '').split('.').pop() || '').toLowerCase()) || 'docx';
  V.kindBadge = f => { const k = KIND[kindOf(f)] || KIND.docx; return `<span class="kb" style="--k:${k[1]}">${k[0]}</span>`; };
  V.kindName = f => (KIND[kindOf(f)] || KIND.docx)[2];
  const previewPath = f => f.preview || (/\.html?$/.test(f.path || '') ? f.path : (f.path || '').replace(/\.\w+$/, '.html'));
  V.docSheet = async f => {
    const { el: sh } = UI.sheet(`<div class="sh-h">${V.kindBadge(f)}<div><b>${esc(f.name || 'Documento')}</b><span class="mu sm">Vista previa · ${esc(V.kindName(f))}</span></div></div>
      <iframe title="Vista previa" sandbox="allow-same-origin allow-popups" style="width:100%;height:62vh;border:0;border-radius:14px;background:#fff"></iframe>
      ${kindOf(f) !== 'html' ? `<button class="btn full" style="margin-top:12px" data-k="open">${I('share', 17)}Abrir el ${esc(V.kindName(f))} de verdad</button>` : ''}`);
    const fr = sh.querySelector('iframe');
    const o = sh.querySelector('[data-k=open]'); if (o) o.onclick = () => V.openFile(f);
    if (!G.Cloud.ready()) { fr.srcdoc = '<body style="font:15px -apple-system;padding:20px;color:#555">En modo demostración no hay documento real.</body>'; return; }
    /* una página que adjuntaste tú es solo un dato para la IA: aquí no se abre nunca */
    if (/^adjuntos\//.test(previewPath(f))) { fr.srcdoc = '<body style="font:15px -apple-system;padding:20px;color:#555">Los archivos que adjuntas no se abren dentro de la app.</body>'; return; }
    try { const h = await G.Cloud.file(previewPath(f)); fr.srcdoc = h ? V.safeDoc(h) : '<body style="font:15px -apple-system;padding:20px;color:#555">Esta entrega no tiene vista previa. Usa «Abrir» para verla en su app.</body>'; }
    catch (e) { UI.toast('No pude abrir la vista previa', 'x', 'var(--red)'); }
  };
  /* el archivo real: el iPhone lo abre en Word/PowerPoint/Excel/Archivos con el menú de compartir */
  const MIME = { docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', pdf: 'application/pdf' };
  V.openFile = async f => {
    if (!G.Cloud.ready()) return UI.toast('En modo demostración no hay archivo real', 'x', 'var(--g)');
    UI.toast('Abriendo…', 'doc', 'var(--uni)');
    let b; try { b = await G.Cloud.blob(f.path); } catch (e) {}
    if (!b) return UI.toast('No encuentro el archivo', 'x', 'var(--red)');
    const file = new File([b], f.name || f.path.split('/').pop(), { type: MIME[kindOf(f)] || b.type || 'application/octet-stream' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch (e) {} return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.target = '_blank'; document.body.appendChild(a); a.click(); a.remove();
  };
  A.chatFile = el => { const m = findMsg(el.dataset.s, el.dataset.id); if (m && m.file) (el.dataset.k === 'open' ? V.openFile : V.docSheet)(m.file); };

  /* ---------- chat ---------- */
  const findMsg = (sec, id) => ((S().chats || {})[sec] || []).find(m => m.ai && m.id === id);
  const fileIcon = f => /^image\//.test(f.type) ? 'map' : 'doc';
  let openBar = false;   // las sugerencias solo salen al ir a escribir
  document.addEventListener('focusin', e => { const b = e.target.closest && e.target.closest('.chatbar'); if (b && e.target.name === 'q') { openBar = true; b.classList.add('open'); } });
  document.addEventListener('focusout', e => { if (e.target.name === 'q') setTimeout(() => { if (document.activeElement && document.activeElement.name === 'q') return; openBar = false; document.querySelectorAll('.chatbar').forEach(b => b.classList.remove('open')); }, 220); });
  /* preguntar desde otra pantalla */
  const focusChat = (sec, text) => setTimeout(() => { const f = document.querySelector(`form[data-act=chatSend][data-s="${sec}"] [name=q]`); if (!f) return; if (text) f.value = text; f.focus(); grow(f); }, 60);
  V.CHATS = { mail: '#/correo', uni: '#/uni', cal: '#/agenda', money: '#/dinero', home: '#/panel' };
  V.askChat = (sec, text) => { const h = V.CHATS[sec]; if (location.hash !== h) location.hash = h; focusChat(sec, text); };
  V.askAbout = m => { if (!att.uni.some(f => f.mat === m.id)) att.uni.push({ mat: m.id, name: m.title, type: '', thumb: '' }); if (location.hash === '#/uni') App.render(); else location.hash = '#/uni'; focusChat('uni', ''); };
  const grow = t => { t.style.height = 'auto'; t.style.height = Math.min(120, t.scrollHeight) + 'px'; };
  document.addEventListener('input', e => { if (e.target.name === 'q' && e.target.nodeName === 'TEXTAREA') grow(e.target); });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target.name === 'q' && matchMedia('(hover:hover)').matches) { e.preventDefault(); e.target.form.requestSubmit(); } });
  const bubbleFiles = fs => fs && fs.length ? `<div class="chf">${fs.map(f => f.thumb ? `<img src="${f.thumb}" alt="${esc(f.name)}">` : `<span class="pill">${I(fileIcon(f), 12)}${esc(f.name)}</span>`).join('')}</div>` : '';
  /* lo que ha cambiado, lo que espera tu permiso y lo que no ha podido */
  const opsHtml = (sec, m) => { const o = m.ops, at = `data-s="${sec}" data-id="${m.id}"`; return `<div class="ops${o.undone ? ' off' : ''}">
      ${o.done.map(t => `<div class="op">${I(o.undone ? 'undo' : 'check', 15, 2.2)}<span>${esc(t)}</span></div>`).join('')}
      ${o.run.map(t => `<div class="op">${I('spark', 15)}<span>${esc(t)}. Te aviso al terminar</span></div>`).join('')}
      ${o.skip.map(t => `<div class="op no">${I('x', 15, 2.2)}<span>${esc(t)}</span></div>`).join('')}
      ${o.ask.map((a, i) => `<div class="op"><span class="grow">¿Borro «${esc(a.text)}»?</span><button class="pill p-r" data-act="chatOp" ${at} data-i="${i}">Borrar</button></div>`).join('')}
      ${o.undone ? '<span class="mu sm">Deshecho: está como antes</span>' : o.undo.length ? `<button class="pill" data-act="chatUndo" ${at}>${I('undo', 14)}Deshacer</button>` : ''}</div>`; };
  A.chatUndo = el => { Store.update(s => { const m = s.chats[el.dataset.s].find(x => x.id === el.dataset.id); if (!m || !m.ops || m.ops.undone) return; Ops.undo(s, m.ops.undo); m.ops.undone = true; m.ops.undo = []; m.ops.ask = []; }); UI.toast('Deshecho', 'undo', 'var(--g)'); App.render(); };
  A.chatOp = async el => {
    const m = findMsg(el.dataset.s, el.dataset.id), a = m && m.ops.ask[+el.dataset.i]; if (!a) return;
    if (!(await UI.confirmSheet({ icon: 'trash', color: 'var(--red)', title: `¿Borrar «${a.text}»?`, sub: 'Podrás deshacerlo desde la conversación', ok: 'Borrar', danger: true }))) return;
    Store.update(s => { const x = s.chats[el.dataset.s].find(k => k.id === m.id), r = Ops.apply(s, [a.op], true); x.ops.ask = x.ops.ask.filter((_, i) => i !== +el.dataset.i); x.ops.done.push(...r.done); x.ops.skip.push(...r.skip); x.ops.undo = r.undo.concat(x.ops.undo); }); App.render();
  };
  V.chatThread = sec => {
    const c = (S().chats || {})[sec] || [], pend = (S().pending || []).filter(p => p.chat === sec);
    if (!c.length && !pend.length) return '';
    const cfg = SEC[sec];
    return `<div class="sec" id="chat-${sec}">Chat con la IA<button class="mu" style="font:500 13.5px var(--f)" data-act="chatClear" data-s="${sec}">Borrar</button></div>
      <div class="cd chat" style="--c:${cfg.color}">${c.slice(-14).map(m => m.ai
        ? `<div class="msg ai${m.ok === false ? ' err' : ''}"><span class="aib ai-g">${I('spark', 13)}</span><div><p>${esc(m.text).replace(/\n/g, '<br>')}</p>
            ${m.draft ? `<button class="pill p-m" data-act="chatDraft" data-s="${sec}" data-id="${m.id}">${I('edit', 11)}Revisar borrador y enviar</button>` : ''}
            ${m.clean && Clean.count(m.clean) ? `<button class="pill p-m" data-act="chatClean" data-id="${m.id}">${I('trash', 11)}Revisar y borrar ${Clean.count(m.clean)}</button>` : ''}
            ${m.file ? `<div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap">${V.kindBadge(m.file)}<button class="pill" data-act="chatFile" data-s="${sec}" data-id="${m.id}">Vista previa</button><button class="pill" data-act="chatFile" data-k="open" data-s="${sec}" data-id="${m.id}">${I('share', 11)}Abrir</button></div>` : ''}
            ${m.ops ? opsHtml(sec, m) : ''}
            ${m.det ? `<a class="pill p-a" href="#/agenda">${I('cal', 11)}${m.det} fecha${m.det > 1 ? 's' : ''} para revisar en Agenda</a>` : ''}
            <span class="mu xs msg-f">${esc(C.hhmm(m.at))}${m.ok !== false && m.id && m.text ? `<button class="hear" data-act="hear" data-s="${sec}" data-id="${m.id}" aria-label="Escuchar la respuesta">${I('head', 14)}Escuchar</button>` : ''}</span></div></div>`
        : `<div class="msg me"><div>${m.text ? `<p>${esc(m.text).replace(/\n/g, '<br>')}</p>` : ''}${bubbleFiles(m.files)}<span class="mu xs">${esc(C.hhmm(m.at))}</span></div></div>`).join('')}
        ${pend.map(() => `<div class="msg ai"><span class="aib ai-g">${I('spark', 13)}</span><div><p class="row"><span class="spin"></span>${cfg.busy}</p></div></div>`).join('')}</div>`;
  };
  V.chatBar = (sec, chips) => {
    const a = att[sec], cfg = SEC[sec];
    return `<div class="chatbar${openBar ? ' open' : ''}">
      ${a.length ? `<div class="chips cha">${a.map((f, i) => `<span class="chip on">${f.thumb ? `<img src="${f.thumb}" alt="">` : I(fileIcon(f), 13)}${esc(f.name.length > 18 ? f.name.slice(0, 16) + '…' : f.name)}<button data-act="chatUnattach" data-s="${sec}" data-i="${i}" aria-label="Quitar">${I('x', 12)}</button></span>`).join('')}</div>`
        : `<div class="chips tips">${chips.map(q => `<button class="chip" data-act="chatChip" data-s="${sec}" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>`}
      <form data-act="chatSend" data-s="${sec}">
        <button type="button" class="cb-a" data-act="chatAttach" data-s="${sec}" aria-label="Adjuntar foto o archivo">${I('plus', 20)}</button>
        <textarea name="q" rows="1" placeholder="${{ mail: 'Pregunta por tu correo', uni: 'Pregunta por tus clases', cal: 'Pregunta o apunta algo', money: 'Apunta un gasto o pregunta', home: 'Pide lo que quieras' }[sec]}" autocomplete="off" aria-label="Mensaje para la IA"></textarea>
        <button class="cb-s" aria-label="Enviar">${I('up', 20, 2.2)}</button></form></div>`;
  };

  /* miniatura pequeña (se guarda en el chat) y foto reducida para subir */
  const shrink = (file, max, q) => new Promise(res => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); c.toBlob(b => res(b), 'image/jpeg', q); };
    img.onerror = () => { URL.revokeObjectURL(url); res(null); };
    img.src = url;
  });
  const dataURL = b => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); });
  A.chatAttach = el => {
    const sec = el.dataset.s, inp = document.createElement('input');
    inp.type = 'file'; inp.multiple = true;
    inp.accept = 'image/*,application/pdf,.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.csv,text/html,.html,.htm';
    inp.onchange = async () => {
      for (const f of Array.from(inp.files || []).slice(0, 6)) {
        let up = f, thumb = '';
        if (/^image\//.test(f.type)) { const big = await shrink(f, 1800, .85); if (big) up = new File([big], f.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }); const t = await shrink(f, 160, .7); if (t) thumb = await dataURL(t); }
        if (up.size > MAX) { UI.toast(`${f.name} pesa demasiado (máx. 15 MB)`, 'x', 'var(--red)'); continue; }
        att[sec].push({ file: up, name: up.name, type: up.type, thumb });
      }
      App.render();
    };
    inp.click();
  };
  A.chatUnattach = el => { att[el.dataset.s].splice(+el.dataset.i, 1); App.render(); };
  A.chatChip = el => { const f = document.querySelector(`form[data-act=chatSend][data-s="${el.dataset.s}"] [name=q]`); if (f) { f.value = el.dataset.q; f.focus(); grow(f); } };
  A.chatClear = async el => { if (await UI.confirmSheet({ icon: 'x', color: 'var(--g)', title: '¿Borrar la conversación?', sub: 'Solo se borra de este iPhone', ok: 'Borrar', danger: true })) { Store.update(s => { (s.chats = s.chats || {})[el.dataset.s] = []; }); App.render(); } };
  let sending = false;
  A.chatSend = async form => {
    const sec = form.dataset.s, q = form.querySelector('[name=q]').value.trim(), files = att[sec].slice();
    if ((!q && !files.length) || sending) return;
    sending = true;
    const at = new Date().toISOString();
    /* los últimos mensajes, para que entienda «borra esos» o «mándaselo a ella» */
    const previo = ((S().chats || {})[sec] || []).slice(-6).filter(m => m.text).map(m => Object.assign({ de: m.ai ? 'ia' : 'yo', texto: m.text.slice(0, 600) }, m.file ? { archivo: m.file.path } : {}, m.ops ? { hecho: m.ops.undone ? ['deshecho por él'] : m.ops.done.slice(0, 8) } : {}));
    Store.update(s => { const c = (s.chats = s.chats || {})[sec] = (s.chats[sec] || []); c.push({ me: true, text: q, files: files.map(f => ({ name: f.name, type: f.type, thumb: f.thumb })), at }); });
    att[sec] = []; form.reset(); form.querySelector('[name=q]').style.height = ''; App.render();
    try {
      if (!G.Cloud.ready()) {
        await new Promise(r => setTimeout(r, 900));
        Store.update(s => s.chats[sec].push({ ai: true, id: 'demo' + Date.now(), text: 'Estás en modo demostración. Con la nube conectada te respondo aquí y, si me lo pides, cambio tus datos, tus trabajos o la propia app.', ok: true, at: new Date().toISOString() }));
      } else {
        const up = [], mats = files.filter(f => f.mat).map(f => f.mat), local = files.filter(f => !f.mat);
        if (local.length) UI.toast(`Subiendo ${local.length} archivo${local.length > 1 ? 's' : ''}…`, 'up', 'var(--uni)');
        for (const f of local) up.push({ path: await G.Cloud.upload(f.file), name: f.name, type: f.type });
        await G.Cloud.request(SEC[sec].agent, { chat: sec, previo, pregunta: q || (mats.length ? 'Resúmeme este archivo' : 'Mira lo que te adjunto'), files: up, materials: mats, datos: Ops.context(S()), label: (q || files.map(f => f.name).join(', ')).slice(0, 80) });
      }
    } catch (e) {
      Store.update(s => s.chats[sec].push({ ai: true, id: 'err' + Date.now(), text: e && e.status === 401 ? 'Tu token de GitHub no vale. Revísalo en Ajustes → Nube.' : 'No he podido enviarlo a la nube. Prueba otra vez en un rato.', ok: false, at: new Date().toISOString() }));
    }
    sending = false; App.render();
    setTimeout(() => { const t = document.getElementById('chat-' + sec); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 120);
  };
  /* borrador de correo que propone la IA: se revisa, se puede cambiar y solo sale tras confirmar */
  A.chatDraft = el => {
    const m = findMsg(el.dataset.s, el.dataset.id); if (!m || !m.draft) return;
    const d = m.draft;
    const { el: sh } = UI.sheet(`<div class="sh-h"><span class="ico" style="--c:var(--mail);width:46px;height:46px;border-radius:14px">${I('edit', 21)}</span><div><b>Borrador de la IA</b><span class="mu sm">Cámbialo lo que quieras</span></div></div>
      <label class="field"><span>Para</span><input name="to" value="${esc(d.to || '')}"></label>
      <label class="field"><span>Asunto</span><input name="sub" value="${esc(d.subject || '')}"></label>
      <label class="field"><span>Mensaje</span><textarea name="body">${esc(d.body || '')}</textarea></label>
      <button class="btn full pri" data-k="send">${I('send', 18)}Revisar y enviar</button>`);
    sh.querySelector('[data-k=send]').onclick = async () => {
      const to = sh.querySelector('[name=to]').value.trim(), sub = sh.querySelector('[name=sub]').value, body = sh.querySelector('[name=body]').value;
      if (await V.sendMail({ to, subject: sub, body, threadId: d.threadId || '' })) App.render();
    };
  };
})(window);
