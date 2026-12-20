# MiCentro

App para iPhone (se instala desde Safari, sin App Store) con correo, universidad, dinero y agenda.

## Qué funciona ya

- **Hoy:** briefing que se lee en voz alta, interruptores de los agentes y lo próximo.
- **Correo:** el agente ordena, prepara respuestas y **siempre pide confirmación** antes de enviar.
- **Universidad:** tareas, material y mensajes; hacer tarea → revisión con rúbrica, nota estimada y doble confirmación para entregar; apuntes, plan de estudio y tarjetas con repaso.
- **Dinero:**
  - **Me deben:** alumnos de clases particulares, clases por día y horas, marcar cobrado y enviar resumen.
  - **Gastos futuros:** se descuentan de la previsión de fin de mes.
  - **Límites por categoría** y **suscripciones** (Claude, iCloud+, abono; revisa los importes en la app).
  - Apuntar gastos e ingresos a mano.
- **Agenda:** añadir a mano o **por voz/texto** («el examen de Derecho es el 26 de enero a las 10»), con bloques de estudio automáticos antes de cada examen.
- Funciona sin conexión, y todos los datos se guardan en el iPhone.

Arranca en **modo demostración**. En Ajustes → «Modo demostración» pasas a tus datos; se conservan alumnos, suscripciones y gastos futuros.

## Lo que falta: agentes en la nube

Hoy los agentes de correo, Canvas e imagin **simulan** su trabajo (modo demostración). Para que lo hagan de verdad falta:

1. **Agentes con Claude Code** (con tu plan de Claude): rutinas programadas que leen Gmail, Canvas (con un token que creas tú en Canvas) e imagin (Open Banking de solo lectura, si lo permite para uso personal).
2. **Almacén privado gratuito** donde dejan los resultados. La app los recoge con `Store.merge()` según el contrato de `js/app.js` (`/run` y `/action`).
3. **Widget en Scriptable** que lee ese mismo almacén.

## Probar en el ordenador

```
python -m http.server 8765
```
Abre `http://127.0.0.1:8765/index.html`. Pruebas del núcleo: `node --test tests/`.
