# Cómo se cargan recetas de otros medios

Sirve para cualquier técnica de cocción. Las fuentes aprobadas están en `data/fuentes/referentes.md` y en `MEDIOS` (`tools/externas.py`). Para sumar un medio nuevo, primero se revisa que se lea sin iniciar sesión, que la nota traiga cantidades y que no lo prohíba su robots.txt o sus términos; después se agrega a ambos lugares.

## Valores de `tecnica`

`freidora de aire`, `horno`, `sartén`, `olla`, `parrilla`, `microondas`, `sin cocción`. Va uno solo: el de la cocción que define el plato (la tarta que se hornea es `horno` aunque el relleno se saltee antes). El validador rechaza cualquier otro valor. Para sumar uno, se agrega a `TECNICAS` en `tools/validar_recetario.py`.

## Pasos

1. `python3 tools/externas.py listar <url de la sección>`: links que todavía no se vieron.
2. `python3 tools/externas.py leer <url>`: muestra la nota y guarda el texto completo en `fuentes/externas/` (carpeta fuera del repositorio).
3. Se reescribe la receta en un JSON con el formato de `data/recetas/externas_2026-12-14.json`: título, descripción, pasos y consejo con palabras propias. Cantidades, tiempos y temperaturas se conservan porque son datos. No se copian fotos ni texto. Si la nota no trae lista de cantidades, no se carga.
4. `python3 tools/externas.py agregar receta.json`: valida y suma la receta a `data/recetas/externas_<fecha>.json`. Rechaza si repite 6 palabras seguidas de la nota (salvo listas de ingredientes y verbos de cocina), si la nota ya se vio, si el título o el slug ya existen, si falta la fecha de la nota o la técnica no es válida.
5. Si la nota no sirve (no es receta, repite una que ya hay, sin cantidades): `python3 tools/externas.py descartar <url> "<motivo>"`.
6. `python3 tools/generar_seed.py && python3 tools/generar_demo.py`, y se sube todo junto. CI falla si el seed o el demo quedan desactualizados.

## Reglas

- Se muestra siempre la fuente con link (`fuente_visible`, `fuente_url`). Si el medio atribuye la receta a una persona o libro, se pone esa atribución también.
- Se cargan pocas por nota y por medio: lo que se publica es una reescritura de datos de cocina, no el artículo.
- Si el medio o la persona pide que se baje una receta, se sigue `docs/legal/reclamos-derechos-de-autor.md`.
- El control de copia detecta frases repetidas, no copia de estructura o de ideas: alguien lo tiene que leer antes de subir.

## Recetas propias (origen `ia`)

Las recetas de `data/recetas/propias_*.json` las escribió Claude a partir de preparaciones clásicas, no vienen de una persona ni de un medio. Llevan `origen: "ia"` y `fuente_visible: "Receta clásica reescrita por Olleando"`. Antes de publicarlas hace falta una lectura humana: tiempos, cantidades y puntos de cocción no se probaron en una cocina.

## Aparatos alternativos

`data/aparatos_alternativos.json` (slug → lista de aparatos) dice con qué otros aparatos sale una receta además del principal (`tecnica`). El filtro "Cocinar con" los cuenta. Los tiempos y la temperatura de la ficha son los del aparato principal. En producción el campo es `recetas.aparatos_alt` (migración 0008) y debe existir antes de desplegar el código.
