# MiCentro

App web para iPhone (se instala desde Safari). JavaScript sin librerías ni compilación: lo que hay en `main` es lo que se publica en GitHub Pages.

Este repositorio es **público**. No lleva datos de nadie: los datos viven en el teléfono y en un buzón privado aparte. Los datos de ejemplo son inventados.

## Piezas

| Archivo | Qué es |
|---|---|
| `js/core.js` | Fechas, dinero, previsiones, lenguaje natural. `Core.VERSION` |
| `js/store.js` | Datos en `localStorage` y datos de ejemplo |
| `js/cloud.js` | Encargos a la nube y fusión de respuestas (`merge` es pura) |
| `js/ops.js` | Lista cerrada de cambios que puede hacer el chat, con deshacer |
| `js/notes.js` | Biblioteca de apuntes, repaso espaciado y el marco aislado del lector |
| `js/clean.js`, `js/learn.js`, `js/grades.js` | Limpieza de correo, memoria, notas |
| `js/fondogl.js` | Movimiento real de cada foto (lava, nieve, olas, niebla…) con WebGL |
| `js/fondo.js` | Fondo vivo de la cabecera: elige foto y movimiento; versión sencilla si no hay WebGL |
| `js/fx.js`, `js/sound.js` | Microinteracciones y sonidos al tocar |
| `js/avisos.js` | Avisos en el iPhone (los envía el buzón privado; aquí solo se activan) |
| `js/ui.js` | Iconos (`I`), hojas (`UI.sheet`), confirmaciones (`UI.confirmSheet`), avisos (`UI.toast`) |
| `js/views-*.js` | Pantallas: `V.x()` devuelve HTML; las acciones son `A.x(el)` y se llaman con `data-act="x"` |
| `js/app.js` | Rutas, pintado (`morph` conserva lo que no cambia), barra de pestañas |
| `fotos/` | Foto de cada paleta (`x.webp` cabecera, `x-m.webp` pequeña) y texturas. Si cambias una ya publicada, sube `FOTOS` en `sw.js` |
| `css/app.css` | Todo el estilo. Colores y temas al principio |

## Reglas

- Todo texto que venga de fuera pasa por `esc()`.
- Enviar, entregar, publicar y borrar siempre preguntan con `UI.confirmSheet`.
- Los elementos que se repiten llevan `data-key`.
- Ancho de referencia: 390 px. Zonas táctiles de 44 px. Textos cortos, en español.
- Colores solo con las variables de `:root`; tiene que verse bien en las diez paletas de `Ops.COLORS`.

## Publicar un cambio

1. Sube la versión en `js/core.js` (`VERSION`) y `sw.js` (`V`). Un archivo nuevo va también en `index.html` y en la lista de `sw.js`.
2. `node --test tests/`
3. `node tools/vista.js vista.html` crea una vista previa en un solo archivo, con datos de ejemplo.

## Fotos

Todas son de uso libre (CC0 o dominio público), reveladas con los tonos de cada paleta:

- Grafito: *Great Sand Dunes National Park*, Lionello DelPiccolo
- Océano: *Blue ocean wave*, Austin Schmid
- Moca: *Forest under fog*, Carmine De Fazio
- Esmeralda: *Evergreen forest in snow*, Dorel Gnatiuc
- Arena: *Muscat desert sunset*, Giorgio Parravicini
- Burdeos: *Matterhorn sunset 2016*, Sam Ferrara
- Invierno: *Mountain with snow near dark skies*, Nathan Anderson
- Volcán: Kīlauea, 23 de noviembre de 2026, U.S. Geological Survey
- Atardecer: *Ocean sunset 1*, Gabriel Garcia Marengo
- Noche: *MountainsWithStars*, Teddy Kelley
- Widgets: *Mist over Savoie woods* (Thomas Tixtaaz), *Mist-shrouded treetops* (Roksolana Zasiadko) y *Muscat desert sunset*

## Voz y gestos

- `js/voice.js` lee en voz alta; `js/fonetica.js` pasa el texto a sonidos y `voz/motor.js` (worker) los convierte en audio dentro del iPhone, sin enviar nada fuera. La voz se baja una vez (35 MB) a la caché `micentro-voz-1`, que se conserva entre versiones. Licencias en `voz/LICENCIA.md`.
- `js/vox.js` es lo que se ve mientras habla y la hoja para elegir voz. `js/gestos.js`: mantener pulsado, deslizar filas, tirar para actualizar y barra que se encoge. Borrar siempre pregunta antes.
