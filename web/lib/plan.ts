/**
 * Planificador de comidas: elige recetas para un período y arma la lista de compras.
 *
 * Sin imports a propósito: así se prueba con `npm test` sin compilar nada. Los datos y la
 * función `normalizar` los pasa quien lo llama (ver lib/datos/demo.ts).
 */

export type IngredientePlan = { texto: string; ingrediente: string | null; gramos: number | null; opcional: boolean };

export type RecetaPlan = {
  slug: string;
  titulo: string;
  categoria: string | null;
  minutos: number | null;
  porciones: number | null;
  etiquetas: string[];
  /** Cómo se cocina: "horno", "sartén", "freidora de aire", "sin cocción", etc. */
  tecnica?: string | null;
  /** Aparatos alternativos declarados para la receta. */
  aparatosAlt?: string[] | null;
  ingredientes: IngredientePlan[];
};

export type Dieta = "todo" | "vegetariano" | "vegano";

export type Preferencias = {
  personas: number;
  dias: number;
  /** Comidas principales por día (almuerzo, o almuerzo y cena). */
  comidas: 1 | 2;
  dieta: Dieta;
  /** Alergias o ingredientes que no se comen. Se busca por nombre y también dentro del texto de cada renglón. */
  excluir: string[];
  /** Equipos con los que se cocina. Sin definir, vale todo. Las recetas "sin cocción" entran siempre. */
  tecnicas?: string[];
};

export type Datos = {
  /** El orden de esta lista desempata las elecciones: pasala ya mezclada. */
  recetas: RecetaPlan[];
  catalogo: Map<string, { categoria: string; basico: boolean; precioKg?: number }>;
  /** De dónde salen los precios del catálogo; se devuelve en el plan para mostrarlo. */
  preciosDe?: { fecha: string; fuente: string; zona: string };
  normalizar: (t: string) => string;
};

export type Compra = {
  ingrediente: string;
  categoria: string;
  /** Suma de los renglones con peso calculable; null si ninguno lo tiene. */
  gramos: number | null;
  /** true si algún renglón no tenía cantidad calculable: la suma queda corta. */
  incompleto: boolean;
  recetas: number;
  /** Costo estimado de `gramos` al precio de referencia; null si falta el precio o la cantidad. */
  precio: number | null;
};

export type Comida = {
  slug: string;
  titulo: string;
  /** Tiempo para el aparato principal de la receta. */
  minutos: number | null;
  /** Solo si falta el aparato principal: cuál es y en cuáles de los elegidos se puede hacer. */
  adaptar: { de: string; a: string[] } | null;
};

export type Plan = {
  dias: { dia: number; comidas: Comida[] }[];
  compras: Compra[];
  /** Suma de los renglones que tienen precio. Es parcial si `sinPrecio` > 0. */
  total: number;
  sinPrecio: number;
  preciosDe: Datos["preciosDe"] | null;
  avisos: string[];
};

/**
 * Categorías del recetario de las que salen los platos principales. Algunas mezclan postres y snacks: los que
 * tienen la etiqueta "postres" se descartan acá y el resto está en datos/excluidas-plan.json.
 */
export const PRINCIPALES = ["Almuerzos rápidos", "Carnes", "Comidas fit", "Gourmet"];

const cumpleDieta = (r: RecetaPlan, d: Dieta) =>
  d === "todo" || r.etiquetas.includes("vegano") || (d === "vegetariano" && r.etiquetas.includes("vegetariano"));

/** Equipos entre los que la persona elige en la encuesta. "sin cocción" no se elige: no necesita equipo. */
export const EQUIPOS = ["freidora de aire", "horno", "sartén", "olla", "parrilla", "microondas"];

const sePuedeHacer = (r: RecetaPlan, tecnicas?: string[]) =>
  !tecnicas || !r.tecnica || r.tecnica === "sin cocción" || tecnicas.includes(r.tecnica) ||
  (r.aparatosAlt ?? []).some((aparato) => tecnicas.includes(aparato));

const adaptacion = (r: RecetaPlan, tecnicas?: string[]): Comida["adaptar"] =>
  !tecnicas || !r.tecnica || r.tecnica === "sin cocción" || tecnicas.includes(r.tecnica)
    ? null
    : { de: r.tecnica, a: (r.aparatosAlt ?? []).filter((aparato) => tecnicas.includes(aparato)) };

/** Categorías del catálogo que definen la proteína de un plato. */
const PROTEINAS = ["carnes", "pollo", "pescados y mariscos", "legumbres"];

/** La del ingrediente obligatorio de esas categorías que más pesa; "otra" si no lleva ninguno. */
function proteina(r: RecetaPlan, catalogo: Datos["catalogo"]): string {
  let mayor: { categoria: string; gramos: number } | null = null;
  for (const i of r.ingredientes) {
    const categoria = i.ingrediente ? catalogo.get(i.ingrediente)?.categoria : undefined;
    if (i.opcional || !categoria || !PROTEINAS.includes(categoria)) continue;
    if (!mayor || (i.gramos ?? 0) > mayor.gramos) mayor = { categoria, gramos: i.gramos ?? 0 };
  }
  return mayor?.categoria ?? "otra";
}

/**
 * `despensa` va de ingrediente a gramos que hay en casa. Con `null` se sabe que lo tenés pero no cuánto:
 * se da por hecho que alcanza. Con un número, se resta de lo que pide el plan.
 */
export function armarPlan(datos: Datos, p: Preferencias, despensa: Map<string, number | null>): Plan {
  const { catalogo, normalizar } = datos;
  const avisos: string[] = [];
  const excluir = p.excluir.map(normalizar).filter(Boolean);
  const contieneExcluido = (r: RecetaPlan) =>
    r.ingredientes.some((i) => {
      const t = normalizar(`${i.ingrediente ?? ""} ${i.texto}`);
      return excluir.some((e) => t.includes(e));
    });

  const pool = datos.recetas.filter(
    (r) => r.categoria && PRINCIPALES.includes(r.categoria) && !r.etiquetas.includes("postres") && cumpleDieta(r, p.dieta) && sePuedeHacer(r, p.tecnicas) && !contieneExcluido(r),
  );
  const huecos = p.dias * p.comidas;
  if (!pool.length) return { dias: [], compras: [], total: 0, sinPrecio: 0, preciosDe: null, avisos: ["No hay recetas principales con esas condiciones. Probá sacar alguna restricción."] };
  if (pool.length < huecos) avisos.push(`Con esas condiciones hay ${pool.length} recetas para ${huecos} comidas: algunas se repiten.`);

  // Ingredientes obligatorios de una receta, sin los básicos. Los renglones sin ingrediente del catálogo son
  // casi todos mezclas de condimentos ("sal y pimienta"): no se cuentan.
  const requeridos = (r: RecetaPlan) =>
    r.ingredientes.flatMap((i) =>
      i.opcional || !i.ingrediente || catalogo.get(i.ingrediente)?.basico ? [] : [{ ...i, ingrediente: i.ingrediente }],
    );
  // Para elegir recetas alcanza con saber si el ingrediente está en la despensa; la cantidad se ajusta al final.
  const necesarios = (r: RecetaPlan) => requeridos(r).filter((i) => !despensa.has(i.ingrediente));

  const usos = new Map<string, number>();
  const aComprar = new Set<string>();
  const elegidas: RecetaPlan[] = [];
  const proteinas = new Map(pool.map((r) => [r.slug, proteina(r, catalogo)]));
  for (let h = 0; h < huecos; h++) {
    // Primero la que menos se usó; después la que no repite la proteína de las dos comidas anteriores (la
    // inmediata pesa más); recién ahí, la que suma menos ingredientes nuevos a la compra.
    const [antepenultima, ultima] = [elegidas[h - 2], elegidas[h - 1]].map((e) => e && proteinas.get(e.slug));
    let mejor: { r: RecetaPlan; usada: number; choque: number; nuevos: number } | null = null;
    for (const r of pool) {
      const usada = usos.get(r.slug) ?? 0;
      const nuevos = new Set(necesarios(r).map((i) => i.ingrediente).filter((c) => !aComprar.has(c))).size;
      const g = proteinas.get(r.slug);
      const choque = g === ultima ? 2 : g === antepenultima ? 1 : 0;
      const gana =
        !mejor ||
        usada < mejor.usada ||
        (usada === mejor.usada && (choque < mejor.choque || (choque === mejor.choque && nuevos < mejor.nuevos)));
      if (gana) mejor = { r, usada, choque, nuevos };
    }
    const r = mejor!.r;
    usos.set(r.slug, (usos.get(r.slug) ?? 0) + 1);
    necesarios(r).forEach((i) => aComprar.add(i.ingrediente));
    elegidas.push(r);
  }

  const suma = new Map<string, Compra>();
  for (const r of elegidas) {
    const factor = p.personas / (r.porciones || p.personas);
    const vistos = new Set<string>();
    for (const i of requeridos(r)) {
      if (despensa.get(i.ingrediente) === null) continue; // lo tiene, sin cantidad: alcanza
      const c =
        suma.get(i.ingrediente) ??
        { ingrediente: i.ingrediente, categoria: catalogo.get(i.ingrediente)?.categoria ?? "otros", gramos: null, incompleto: false, recetas: 0, precio: null };
      if (i.gramos == null) c.incompleto = true;
      else c.gramos = (c.gramos ?? 0) + i.gramos * factor;
      if (!vistos.has(i.ingrediente)) c.recetas++;
      vistos.add(i.ingrediente);
      suma.set(i.ingrediente, c);
    }
  }
  const compras = [...suma.values()]
    .map((c) => {
      const tengo = despensa.get(c.ingrediente) ?? 0;
      const falta = c.gramos == null ? null : Math.max(0, c.gramos - tengo);
      // Si lo que se puede calcular ya está cubierto, el renglón sin cantidad no justifica comprar más.
      return { ...c, gramos: falta == null ? null : Math.round(falta), cubierto: falta === 0 };
    })
    .filter((c) => !c.cubierto && (c.gramos !== 0 || c.incompleto))
    .map(({ cubierto: _, ...c }) => {
      const kg = catalogo.get(c.ingrediente)?.precioKg;
      return { ...c, precio: c.gramos != null && kg ? Math.round((c.gramos / 1000) * kg) : null };
    })
    .sort((a, b) => a.categoria.localeCompare(b.categoria, "es") || a.ingrediente.localeCompare(b.ingrediente, "es"));

  const dias = Array.from({ length: p.dias }, (_, d) => ({
    dia: d + 1,
    comidas: elegidas
      .slice(d * p.comidas, (d + 1) * p.comidas)
      .map((r) => ({ slug: r.slug, titulo: r.titulo, minutos: r.minutos, adaptar: adaptacion(r, p.tecnicas) })),
  }));
  const total = compras.reduce((t, c) => t + (c.precio ?? 0), 0);
  return { dias, compras, total, sinPrecio: compras.filter((c) => c.precio == null).length, preciosDe: datos.preciosDe ?? null, avisos };
}
