# Referentes de recetas externas

Estado: **PARCIAL (14/12/2026, tercera pasada, sin limitarse a freidora de aire).** Hay 3 medios argentinos y 5 canales de YouTube verificados. Ninguna categoría llega a 5 referentes. Los medios argentinos cubren las 9 categorías, pero publican poco de freidora de aire: sus recetas son de horno, sartén o sin cocción, y la app hoy solo tiene la técnica `freidora de aire`.

## Qué relevé de la app

- 9 categorías (las que usa `data/recetas`): Postres, Snacks y picadas, Desayunos y meriendas, Almuerzos rápidos, Verduras y guarniciones, Panes pizzas y masas, Comidas fit, Carnes, Gourmet.
- Técnica: las 888 recetas son de `freidora de aire`. Busqué solo recetas de freidora de aire.
- Origen permitido para lo externo: `web` y `video` (enum `origen_receta`). El validador exige título, descripción, ingredientes, al menos un paso y dificultad (fácil/media/difícil).

## Referentes verificados

Criterio de fecha: publicó algo desde el 15/09/2026. La fecha sale del feed RSS público de cada canal (`youtube.com/feeds/videos.xml`), que trae título, fecha y descripción de los últimos 15 videos. Todos son canales de YouTube y se pueden leer automáticamente solo por ese feed: las páginas de video de YouTube devuelven la pantalla anti-bot de Google ("sorry") y no las esquivé. Los seguidores no figuran en el feed, así que no los anoto.

| Canal | Link | Última publicación vista | Último video de freidora de aire | País | Por qué entra |
|---|---|---|---|---|---|
| Paulina Cocina | [canal](https://www.youtube.com/@PaulinaCocina) · [sitio](https://www.paulinacocina.net/) | 13/12/2026 (canal); 11/11/2026 (sitio) | 27/11/2026 ([short](https://www.youtube.com/shorts/PdTt-pCc3s8)); en el sitio, la última receta de freidora es del 16/06/2026 | Argentina (un medio argentino la presenta como creadora de recetas); el sitio mezcla platos y vocabulario de España | La descripción del canal trae ingredientes y tiempos. El sitio publica recetas escritas, accesibles sin sesión, con ingredientes, cantidades, tiempos y temperatura; leí 3 (ver `vistas.json`). Lectura automática: el schema Recipe de las notas de freidora trae un solo ingrediente, así que hay que leer el texto de la página. |
| La cocina de María y Miki | [canal](https://www.youtube.com/@LaCocinaDeMariayMiki) | 11/12/2026 | 23/10/2026 ([video](https://www.youtube.com/watch?v=zB1JxyFiD0U)) | no verificado; usa español de España (solomillo, "gr.") | Descripciones con lista de ingredientes y cantidades. Solo 1 de los 15 videos recientes menciona freidora de aire: los otros no dicen con qué equipo se cocinan. |
| La Cocina de Inma López | [canal](https://www.youtube.com/@LaCocinaDeInmaLopez) | 14/12/2026 | 10/12/2026 ([video](https://www.youtube.com/watch?v=w0LDUTjJIRM)) | no verificado; español de España | Varios videos de freidora de aire en diciembre (recetas navideñas, quiche, estofado de garbanzos). Descripciones largas; no revisé si traen cantidades en todas. |
| Recetas Airfryer con Nuria | [canal](https://www.youtube.com/@RecetasAirfryerNuria) | 04/12/2026 | 04/12/2026 ([short](https://www.youtube.com/shorts/nLtRp_wnXkE)) | no verificado; español de España | Todo el canal es de freidora de aire. Las descripciones que vi son más texto promocional (marcas) que lista de ingredientes: hay que mirar caso por caso. |
| Gladys recetas fáciles y más | [canal](https://www.youtube.com/@recetasfaciles_freidoradeaire) | 21/09/2026 | 21/09/2026 ([short](https://www.youtube.com/shorts/F8n-Y3SR5Ns)) | no verificado | Canal de freidora de aire con ingredientes en la descripción ("1 pollo entero", "200 ml jugo de naranja"). Casi fuera de ventana: su última publicación es del 21/09. |

Los canales españoles usan vocabulario y marcas que hay que pasar a rioplatense (solomillo, patatas, hojaldre de marca). Por eso Paulina Cocina es el único con prioridad alta por el criterio de Argentina.

## Por categoría

Solo anoto lo que vi en los feeds. Las demás quedan sin referentes.

| Categoría | Referentes con evidencia |
|---|---|
| Almuerzos rápidos | Paulina Cocina, La cocina de María y Miki (sándwich Montecristo), Recetas Airfryer con Nuria (gnocchi en 5 a 12 min) |
| Comidas fit | Paulina Cocina (pescado en papillot, tortilla de vegetales) |
| Verduras y guarniciones | Paulina Cocina, Recetas Airfryer con Nuria (setas con ajo y perejil) |
| Carnes | Gladys (pollo entero), Paulina Cocina |
| Snacks y picadas | Recetas Airfryer con Nuria (hojaldres de paté y de queso, palitos de queso y mostaza) |
| Postres | Recetas Airfryer con Nuria (hojaldres de chocolate y banana, corazones de Nutella) |
| Gourmet | La Cocina de Inma López (recetas navideñas en freidora de aire) |
| Desayunos y meriendas | ninguno |
| Panes, pizzas y masas | ninguno |

No llegué a 5 en ninguna categoría. Un mismo canal figura en varias, como pide la consigna.

## Referentes argentinos, todas las técnicas

Los tres son medios con sección de recetas diaria, texto completo sin iniciar sesión, ingredientes con cantidades y tiempos o temperaturas. Fecha tomada de `datePublished` de cada nota. Seguidores: no figuran en las páginas. Lectura automática: sí, por el HTML (el schema Recipe viene vacío, hay que leer el texto).

| Medio | Link | Última publicación vista | Qué leí |
|---|---|---|---|
| La Nación · Recetas | [sección](https://www.lanacion.com.ar/recetas/) | 13/12/2026 | [Budín de duraznos](https://www.lanacion.com.ar/recetas/como-preparar-un-budin-de-duraznos-humedo-y-cremoso-con-solo-tres-ingredientes-nid12122026) (12/12): 4 ingredientes con cantidades, horno a 170 °C, 35 a 50 minutos. Unas 9 recetas por semana en diciembre. |
| Diario Uno (Mendoza) · Recetas | [sección](https://www.diariouno.com.ar/recetas) | 14/12/2026 | [Vitel toné de Maru Botana](https://www.diariouno.com.ar/recetas/receta-vitel-tone-maru-botana-navidad-y-ano-nuevo-ingredientes-y-paso-paso-n1625618) (14/12) y [yogur griego casero](https://www.diariouno.com.ar/recetas/yogur-griego-casero-la-receta-cremosa-y-delicada-mejor-que-del-supermercado-n1625717) (14/12): listas con cantidades. La [ensalada Waldorf](https://www.diariouno.com.ar/recetas/receta-ensalada-waldorf-fresca-original-e-ideal-acompanar-carnes-n1625388) no trae lista de cantidades. |
| LM Neuquén · El Comedor | [sección](https://www.lmneuquen.com/recetas-faciles) | 14/12/2026 | [Bombas de papa rellenas](https://www.lmneuquen.com/el-comedor/papa-la-receta-definitiva-hacer-bombas-rellenas-casa-n1264830) (14/12): 7 ingredientes con gramos y pasos; fríe en aceite. |

Notas que conviene saber antes de usarlos:

- La Nación publica muchas notas de Navidad en diciembre y varias traen "imagen ilustrativa con IA". Algunas de sus notas atribuyen recetas a chefs o a Doña Petrona sin dar una fuente propia: revisar la atribución antes de cargar.
- Diario Uno y LM Neuquén firman con periodistas o con "Redacción"; no son recetaristas.
- Ninguno es de freidora de aire. Cargar recetas de horno o sartén exige definir qué valor va en `tecnica`, que hoy es siempre `freidora de aire`.

Categorías con evidencia en las notas que vi (títulos de La Nación entre el 24/11 y el 13/12, más lo de Diario Uno y LM Neuquén):

| Categoría | Ejemplos |
|---|---|
| Postres | postre de maní, tiramisú navideño, torta húmeda de coco, lemon pie sin horno (LM Neuquén) |
| Desayunos y meriendas | budín de duraznos, budín casero, brownie, galletas de jengibre sin harina ni azúcar |
| Snacks y picadas | trufas saladas de jamón y nueces, huevos rellenos, rellenos salados para pionono |
| Almuerzos rápidos | tomates rellenos con atún y arroz, tarta sin harina |
| Verduras y guarniciones | ensalada rusa, ensalada de pera asada, ensalada Waldorf (Diario Uno), bombas de papa rellenas (LM Neuquén) |
| Panes, pizzas y masas | pan dulce relleno de cookies, pionono, masa de pastafrola salada (Diario Uno) |
| Comidas fit | tarta sin harina, galletas de jengibre sin harina ni azúcar, yogur griego casero (Diario Uno) |
| Carnes | matambre arrollado, lengua a la vinagreta, asado de cerdo a la naranja, pollo deshuesado relleno (Diario Uno) |
| Gourmet | vitel toné en versión finger food, vitel toné de Maru Botana (Diario Uno) |

Esta asignación sale de los títulos y de las notas que abrí; no abrí cada una.

## Fuentes descartadas

Medios que abrí en la primera pasada; leen bien por máquina pero la última nota de freidora de aire que vi es anterior al 15/09/2026:

| Fuente | Última nota vista |
|---|---|
| [Cadena 3](https://www.cadena3.com/noticia/recetas/descubri-como-hacer-torreznos-crujientes-en-freidora-de-aire_563279) | 17/06/2026 |
| [La Gaceta](https://www.lagaceta.com.ar/nota/1122566/sociedad/que-cocinar-freidora-aire-siete-comidas-te-simplificaran-vida.html) | 31/01/2026 |
| [Canal 26](https://www.canal26.com/recetas/2025/08/27/cinco-preparaciones-faciles-y-deliciosas-que-podes-cocinar-en-la-freidora-de-aire-para-simplificar-tu-dia-a-dia/) | 27/08/2025 |
| [LM Neuquén](https://www.lmneuquen.com/el-comedor/cocinar-rico-y-aceite-recetas-faciles-sacarle-el-jugo-la-freidora-aire-n1193523) | 05/06/2025 |
| [El Sol](https://www.elsol.com.ar/recetas/dos-practicas-y-deliciosas-recetas-para-tu-freidora-de-aire/) | 30/08/2024 |
| [El Cronista](https://www.cronista.com/clase/gourmet/freidora-de-aire-3-recetas-saludables-para-cuando-te-agarran-ganas-de-comer-algo-dulce) | 23/07/2024 |
| [Cookpad Argentina](https://cookpad.com/ar/recetas/25035751) | 17/09/2025 (receta suelta) |
| Javi entre fogones, CovalPlato | 04/07/2026 y sin videos de freidora en los últimos 15 |
| Canales argentinos de YouTube: Maru Botana ([canal](https://www.youtube.com/@MaruBotanaOficial)), Argentino cocina, COCINA ARGENTINA | 01/04/2025, 13/07/2025 y 22/06/2023: sin videos en los últimos 90 días |

## Límites y pendientes

- C5N (`www.c5n.com`) devuelve 403 "Request blocked by security policy". No lo esquivé. Es un medio argentino con muchas notas de air fryer, pero no lo pude leer.
- El feed de YouTube muestra solo los últimos 15 videos: un canal puede tener más recetas de freidora de aire fuera de esa ventana.
- La búsqueda web no devuelve fechas ni país. Solo pude confirmar el país de Paulina Cocina, y por un medio, no por el canal.
- paulinacocina.net publicó posts hasta el 11/11/2026, pero ninguno de freidora de aire en los últimos 90 días; la última nota de freidora es del 16/06/2026.
- No encontré canales argentinos activos de YouTube. El sitio de Maru Botana (`marubotana.com`) redirige a una página institucional y no tiene sección de recetas; no pude leerlo. Los handles `@cocinerosargentinos` y `@Cocinaderestauranteencasa` no existen o no abren. El programa Cocineros Argentinos terminó en 2024, según una nota que vi en la búsqueda.
- Si conocés recetaristas argentinos de freidora de aire o de otras técnicas, pasame el nombre y los reviso.
- Hosts agregados al entorno `Olleando` en esta sesión: www.c5n.com, www.elsol.com.ar, www.cronista.com, www.cadena3.com, www.lmneuquen.com, www.lagaceta.com.ar, www.canal26.com, cookpad.com y www.youtube.com, www.paulinacocina.net, www.diariouno.com.ar, www.lanacion.com.ar y www.marubotana.com.
