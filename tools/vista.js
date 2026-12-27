/* MiCentro · vista previa: junta toda la app en un solo HTML con datos de ejemplo.
   uso: node tools/vista.js salida.html
   La app lo abre en un marco aislado: no ve tus datos, no guarda nada y no sale a internet. */
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
const rd = f => fs.readFileSync(path.join(R, f), 'utf8');
/* las fotos de cada paleta van dentro, en su versión pequeña */
const uri = f => `url(data:image/${f.endsWith('png') ? 'png' : 'webp'};base64,${fs.readFileSync(path.join(R, 'fotos', f)).toString('base64')})`;
const fotos = c => c.replace(/--mini:url\([^)]*\)/g, '--mini:var(--foto)').replace(/url\(\.\.\/fotos\/([\w-]+)\.(webp|png)\)/g, (_, n, e) => uri(n + (e === 'webp' ? '-m.webp' : '.png')));
const before = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; frame-src 'self' about: blob:">
<script>document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a&&!e.defaultPrevented){e.preventDefault();location.hash=a.getAttribute('href').slice(1)}});</script>`;
let h = rd('index.html');
h = h.replace(/<link[^>]+rel="(?:manifest|icon|apple-touch-icon|apple-touch-startup-image)"[^>]*>\s*/g, '');
h = h.replace(/<link[^>]+rel="stylesheet"[^>]*href="([^"?]+)[^>]*>/g, (_, f) => `<style>${fotos(rd(f)).replace(/<\/style/gi, '<\\/style')}</style>`);
h = h.replace(/<script src="([^"?]+)[^"]*"><\/script>/g, (_, f) => `<script>${rd(f).replace(/<\/script/gi, '<\\/script')}</script>`);
h = h.replace(/<head[^>]*>/i, m => m + before);
if (/<script[^>]+src=|<link[^>]+href=|\.\.\/fotos/.test(h)) { console.error('Queda algún archivo sin incluir'); process.exit(1); }
const out = process.argv[2]; if (!out) { console.error('Falta el archivo de salida'); process.exit(1); }
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); fs.writeFileSync(out, h); console.log(`Vista previa: ${Math.round(h.length / 1024)} KB`);
