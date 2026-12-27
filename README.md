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
| `js/ui.js` | Iconos (`I`), hojas (`UI.sheet`), confirmaciones (`UI.confirmSheet`), avisos (`UI.toast`) |
| `js/views-*.js` | Pantallas: `V.x()` devuelve HTML; las acciones son `A.x(el)` y se llaman con `data-act="x"` |
| `js/app.js` | Rutas, pintado (`morph` conserva lo que no cambia), barra de pestañas |
| `css/app.css` | Todo el estilo. Colores y temas al principio |

## Reglas

- Todo texto que venga de fuera pasa por `esc()`.
- Enviar, entregar, publicar y borrar siempre preguntan con `UI.confirmSheet`.
- Los elementos que se repiten llevan `data-key`.
- Ancho de referencia: 390 px. Zonas táctiles de 44 px. Textos cortos, en español.
- Colores solo con las variables de `:root`; tiene que verse bien en los tres temas (blanco, noche y esmeralda).

## Publicar un cambio

1. Sube la versión en `js/core.js` (`VERSION`) y `sw.js` (`V`). Un archivo nuevo va también en `index.html` y en la lista de `sw.js`.
2. `node --test tests/`
3. `node tools/vista.js vista.html` crea una vista previa en un solo archivo, con datos de ejemplo.
