# Fotos propias por receta

Cada receta puede tener su imagen en `web/public/fotos/<slug>.webp` (960×640, generada con IA). La lista de recetas que ya la tienen está en `web/datos/fotos.json`. Si una receta no figura ahí, el sitio usa la foto genérica del tipo de plato (`/platos`).

Herramienta: `python3 tools/fotos.py`

- `pendientes N`: las próximas N recetas sin foto (máximo 25, `LOTE_MAX`), con el prompt de cada una (sale del título, la descripción y los ingredientes). Las recetas de `EXCLUIDAS` no se piden: su foto salió mal y se quedan con la imagen del tipo de plato.
- `registrar SLUG ARCHIVO`: convierte la imagen a webp en `web/public/fotos` y suma el slug a `fotos.json`.
- `estado`: cuántas hay y cuántas faltan.

Las imágenes se generan con el conector de Figma (`generate_image`, modelo `gemini-3.1-flash-lite-image`, 960×640) en el archivo `d1e8GxmXGSpJUNWqQCwh3n`. Cada llamada gasta créditos de Figma de la cuenta. Hoy no hay forma de leer el costo por imagen ni el saldo desde acá.

La tarea diaria toma las próximas 25 pendientes, las baja, las registra y sube todo a la rama `claude/fotos-por-receta`, que tiene un único PR abierto. No mergea: lo hace una persona. Como las pendientes se calculan contra `fotos.json`, las recetas nuevas que se carguen entran solas en la cola.
