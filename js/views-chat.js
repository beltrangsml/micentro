/* MiCentro · chat de IA (Correo, Uni, Agenda) con fotos y archivos,
   y documentos de la IA (Word, PowerPoint, Excel, PDF): vista previa y abrir el archivo real. */
(function (G) {
  'use strict';
  const { I, esc } = UI, C = Core, V = G.Views, A = G.Act;
  const S = () => Store.s;
  const SEC = { mail: { agent: 'correo', color: 'var(--mail)', name: 'Correo' }, uni: { agent: 'uni', color: 'var(--uni)', name: 'Uni' }, cal: { agent: 'agenda', color: 'var(--cal)', name: 'Agenda' } };
  const att = { mail: [], uni: [], cal: [] };   // adjuntos elegidos y aún no enviados (solo en memoria)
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
    try { fr.srcdoc = await G.Cloud.file(previewPath(f)) || '<body style="font:15px -apple-system;padding:20px;color:#555">Esta entrega no tiene vista previa. Usa «Abrir» para verla en su app.</body>'; }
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
  const bubbleFiles = fs => fs && fs.length ? `<div class="chf">${fs.map(f => f.thumb ? `<img src="${f.thumb}" alt="${esc(f.name)}">` : `<span class="pill">${I(fileIcon(f), 12)}${esc(f.name)}</span>`).join('')}</div>` : '';
  V.chatThread = sec => {
    const c = (S().chats || {})[sec] || [], pend = (S().pending || []).filter(p => p.chat === sec);
    if (!c.length && !pend.length) return '';
    const cfg = SEC[sec];
    return `<div class="sec" id="chat-${sec}">Chat con la IA<button class="mu" style="font:500 13.5px var(--f)" data-act="chatClear" data-s="${sec}">Borrar</button></div>
      <div class="cd chat" style="--c:${cfg.color}">${c.slice(-14).map(m => m.ai
        ? `<div class="msg ai${m.ok === false ? ' err' : ''}"><span class="aib ai-g">${I('spark', 13)}</span><div><p>${esc(m.text).replace(/\n/g, '<br>')}</p>
            ${m.draft ? `<button class="pill p-m" data-act="chatDraft" data-s="${sec}" data-id="${m.id}">${I('edit', 11)}Revisar borrador y enviar</button>` : ''}
            ${m.file ? `<div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap">${V.kindBadge(m.file)}<button class="pill" data-act="chatFile" data-s="${sec}" data-id="${m.id}">Vista previa</button><button class="pill" data-act="chatFile" data-k="open" data-s="${sec}" data-id="${m.id}">${I('share', 11)}Abrir</button></div>` : ''}
            ${m.det ? `<a class="pill p-a" href="#/agenda">${I('cal', 11)}${m.det} fecha${m.det > 1 ? 's' : ''} para revisar en Agenda</a>` : ''}
            <span class="mu xs">${esc(C.hhmm(m.at))}</span></div></div>`
        : `<div class="msg me"><div>${m.text ? `<p>${esc(m.text).replace(/\n/g, '<br>')}</p>` : ''}${bubbleFiles(m.files)}<span class="mu xs">${esc(C.hhmm(m.at))}</span></div></div>`).join('')}
        ${pend.map(() => `<div class="msg ai"><span class="aib ai-g">${I('spark', 13)}</span><div><p class="row" style="gap:8px"><span class="pulse" style="--c:#8b7bff"></span>Pensando en la nube…</p></div></div>`).join('')}</div>`;
  };
  V.chatBar = (sec, chips) => {
    const a = att[sec], cfg = SEC[sec];
    return `<div class="chatbar">
      ${a.length ? `<div class="chips cha">${a.map((f, i) => `<span class="chip on">${f.thumb ? `<img src="${f.thumb}" alt="">` : I(fileIcon(f), 13)}${esc(f.name.length > 18 ? f.name.slice(0, 16) + '…' : f.name)}<button data-act="chatUnattach" data-s="${sec}" data-i="${i}" aria-label="Quitar">${I('x', 12)}</button></span>`).join('')}</div>`
        : `<div class="chips" style="margin:0 0 10px;padding:0">${chips.map(q => `<button class="chip" data-act="chatChip" data-s="${sec}" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>`}
      <form class="row" style="gap:8px" data-act="chatSend" data-s="${sec}">
        <button type="button" class="circ" style="width:46px;height:46px;flex:none" data-act="chatAttach" data-s="${sec}" aria-label="Adjuntar foto o archivo">${I('plus', 20)}</button>
        <input name="q" placeholder="Pregunta o pide algo a la IA…" autocomplete="off" style="flex:1;min-width:0;height:46px;border-radius:23px;background:var(--s2);border:.5px solid var(--hl);padding:0 18px;font-size:16px;outline:none">
        <button class="ai-g" style="width:46px;height:46px;border-radius:50%;display:grid;place-items:center;flex:none" aria-label="Enviar">${I('up', 20, 2.2)}</button></form></div>`;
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
    inp.accept = 'image/*,application/pdf,.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.csv';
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
  A.chatChip = el => { const f = document.querySelector(`form[data-act=chatSend][data-s="${el.dataset.s}"] input`); if (f) { f.value = el.dataset.q; f.focus(); } };
  A.chatClear = async el => { if (await UI.confirmSheet({ icon: 'x', color: 'var(--g)', title: '¿Borrar la conversación?', sub: 'Solo se borra de este iPhone', ok: 'Borrar', danger: true })) { Store.update(s => { (s.chats = s.chats || {})[el.dataset.s] = []; }); App.render(); } };
  let sending = false;
  A.chatSend = async form => {
    const sec = form.dataset.s, q = form.querySelector('input').value.trim(), files = att[sec].slice();
    if ((!q && !files.length) || sending) return;
    sending = true;
    const at = new Date().toISOString();
    Store.update(s => { const c = (s.chats = s.chats || {})[sec] = (s.chats[sec] || []); c.push({ me: true, text: q, files: files.map(f => ({ name: f.name, type: f.type, thumb: f.thumb })), at }); });
    att[sec] = []; form.reset(); App.render();
    try {
      if (!G.Cloud.ready()) {
        await new Promise(r => setTimeout(r, 900));
        Store.update(s => s.chats[sec].push({ ai: true, id: 'demo' + Date.now(), text: 'Estás en modo demostración. Con la nube conectada leo tu ' + (sec === 'mail' ? 'Gmail' : sec === 'uni' ? 'Canvas' : 'calendario') + (files.length ? ' y los archivos que me mandes' : '') + ' y te respondo aquí.', ok: true, at: new Date().toISOString() }));
      } else {
        const up = [];
        if (files.length) UI.toast(`Subiendo ${files.length} archivo${files.length > 1 ? 's' : ''}…`, 'up', 'var(--uni)');
        for (const f of files) up.push({ path: await G.Cloud.upload(f.file), name: f.name, type: f.type });
        await G.Cloud.request(SEC[sec].agent, { chat: sec, pregunta: q || 'Mira lo que te adjunto', files: up, label: (q || files.map(f => f.name).join(', ')).slice(0, 80) });
      }
    } catch (e) {
      Store.update(s => s.chats[sec].push({ ai: true, id: 'err' + Date.now(), text: e.status === 401 ? 'Tu token de GitHub no vale. Revísalo en Ajustes → Nube.' : 'No he podido enviarlo a la nube. Prueba otra vez en un rato.', ok: false, at: new Date().toISOString() }));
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
      <button class="btn full" style="background:var(--mail);color:#fff" data-k="send">${I('send', 18)}Revisar y enviar</button>`);
    sh.querySelector('[data-k=send]').onclick = async () => {
      const to = sh.querySelector('[name=to]').value.trim(), sub = sh.querySelector('[name=sub]').value, body = sh.querySelector('[name=body]').value;
      if (!to) return UI.toast('Falta el destinatario', 'x', 'var(--red)');
      UI.close(); await new Promise(r => setTimeout(r, 380));
      if (!(await UI.confirmSheet({ title: '¿Envío este correo?', sub: `A ${to} · desde tu Gmail`, quote: body, note: 'Nada sale sin que pulses Enviar', ok: 'Enviar ahora' }))) return UI.toast('No se ha enviado', 'x', 'var(--g)');
      const sent = await G.Cloud.action('mail.send', { to, subject: sub, body, threadId: d.threadId || '' });
      UI.toast(sent ? 'Enviando desde tu Gmail…' : 'Enviado (demostración)');
    };
  };
})(window);
