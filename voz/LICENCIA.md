# Voz propia de MiCentro

- **Voz** (`es.mcv`): modelo Piper `es_ES-sharvard-medium` (https://huggingface.co/rhasspy/piper-voices), entrenado con el
  Sharvard Corpus en español, © sus autores, Universidad de Edimburgo (https://datashare.ed.ac.uk/handle/10283/574), licencia
  Creative Commons Reconocimiento 3.0 (http://creativecommons.org/licenses/by/3.0/). **Modificado**: los pesos se han pasado a
  8 bits para que ocupe menos; el motor los devuelve a su tamaño al abrirla.
- **Motor** (`ort.mjs`, `ort.wasm`): ONNX Runtime Web 1.31.1, © Microsoft, licencia MIT.
- La conversión de texto a sonidos (`js/fonetica.js`) es propia de MiCentro.
