# Referentes de recetas externas

Estado: **INCOMPLETO (primera corrida, 14/12/2026).** Ningún referente verificado cumple todos los criterios. La próxima corrida no debe darlo por hecho: hay que rehacer la búsqueda cuando se resuelvan los bloqueos de abajo.

## Qué relevé de la app

- 9 categorías (las que usa `data/recetas`): Postres, Snacks y picadas, Desayunos y meriendas, Almuerzos rápidos, Verduras y guarniciones, Panes pizzas y masas, Comidas fit, Carnes, Gourmet.
- Técnica: las 888 recetas son de `freidora de aire`. Por eso busqué solo recetas de freidora de aire.
- Origen permitido para lo externo: `web` y `video` (enum `origen_receta`). El validador exige título, descripción, ingredientes, al menos un paso y dificultad (fácil/media/difícil).

## Criterio de fecha

"Publicó algo en los últimos 90 días" = desde el 15/09/2026. Fecha tomada del `datePublished` de la página.

## Fuentes que abrí (ninguna cumple la fecha)

| Fuente | Plataforma | Última publicación de freidora de aire que vi | Se lee automático | Motivo |
|---|---|---|---|---|
| Cadena 3 · Recetas | sitio | 17/06/2026 ([nota](https://www.cadena3.com/noticia/recetas/descubri-como-hacer-torreznos-crujientes-en-freidora-de-aire_563279)) | sí (200, schema NewsArticle) | fuera de ventana |
| La Gaceta (Tucumán) | sitio | 31/01/2026 ([nota](https://www.lagaceta.com.ar/nota/1122566/sociedad/que-cocinar-freidora-aire-siete-comidas-te-simplificaran-vida.html)) | sí | fuera de ventana |
| Canal 26 · Recetas | sitio | 27/08/2025 ([nota](https://www.canal26.com/recetas/2025/08/27/cinco-preparaciones-faciles-y-deliciosas-que-podes-cocinar-en-la-freidora-de-aire-para-simplificar-tu-dia-a-dia/)) | sí | fuera de ventana |
| LM Neuquén · El Comedor | sitio | 05/06/2025 ([nota](https://www.lmneuquen.com/el-comedor/cocinar-rico-y-aceite-recetas-faciles-sacarle-el-jugo-la-freidora-aire-n1193523)) | sí | fuera de ventana |
| El Sol (Mendoza) · Recetas | sitio | 30/08/2024 ([nota](https://www.elsol.com.ar/recetas/dos-practicas-y-deliciosas-recetas-para-tu-freidora-de-aire/)) | sí | fuera de ventana |
| El Cronista · Clase/Gourmet | sitio | 23/07/2024, modificada 24/09/2025 ([nota](https://www.cronista.com/clase/gourmet/freidora-de-aire-3-recetas-saludables-para-cuando-te-agarran-ganas-de-comer-algo-dulce)) | sí | fuera de ventana |
| Cookpad Argentina (receta de usuaria) | sitio | 17/09/2025 ([receta](https://cookpad.com/ar/recetas/25035751)) | sí (schema Recipe) | fuera de ventana; es una receta suelta, no un referente |

Son notas sueltas de medios generalistas, no autores con publicación sostenida. No encontré seguidores en ninguna fuente, así que no los anoto.

## Por categoría

Sin referentes verificados en las 9 categorías.

## Bloqueos de esta corrida

- No pude abrir **C5N** (`www.c5n.com`): el sitio devuelve 403 "Request blocked by security policy". No lo esquivé. Es un medio con muchas notas de air fryer (flan, alfajores, bizcocho, empanadas), pero no lo pude leer.
- **YouTube** no está en los hosts permitidos del entorno, así que no pude revisar canales ni descripciones.
- La búsqueda web no devuelve fechas; solo pude fechar lo que abrí.
- Las páginas de etiquetas de Cadena 3, Cookpad y Cronista no listan notas sin JavaScript.
- Agregué al entorno `Olleando` los hosts www.c5n.com, www.elsol.com.ar, www.cronista.com, www.cadena3.com, www.lmneuquen.com, www.lagaceta.com.ar, www.canal26.com y cookpad.com.
