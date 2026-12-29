/** Tipo de cada receta y sus ingredientes necesarios (sin básicos ni opcionales), como posiciones en el catálogo. */
export type IngredientesPorReceta = { categoria: string | null; ingredientes: number[] }[];

/**
 * Qué conviene sumar a continuación, según lo que ya se eligió.
 *
 * Cada receta que pide un ingrediente le suma 1 / (cosas que todavía faltan para esa receta)²: pesa que el
 * ingrediente se repita en muchas recetas y, sobre todo, que acerque a completarlas. Con la despensa vacía
 * salen los más repetidos en recetas cortas; con cosas elegidas, los que mejor combinan con ellas.
 * Si hay un tipo de receta elegido, solo cuentan las de ese tipo.
 */
export function sugerirRapidos(
  recetas: IngredientesPorReceta,
  nombres: string[],
  elegidos: string[],
  cuantos: number,
  categoria = "",
): string[] {
  const mios = new Set(elegidos);
  const puntos = new Map<number, number>();
  for (const receta of recetas) {
    if (categoria && receta.categoria !== categoria) continue;
    const faltan = receta.ingredientes.filter((i) => !mios.has(nombres[i]));
    for (const i of faltan) puntos.set(i, (puntos.get(i) ?? 0) + 1 / faltan.length ** 2);
  }
  return [...puntos]
    .sort((a, b) => b[1] - a[1] || nombres[a[0]].localeCompare(nombres[b[0]], "es"))
    .slice(0, cuantos)
    .map(([i]) => nombres[i]);
}
