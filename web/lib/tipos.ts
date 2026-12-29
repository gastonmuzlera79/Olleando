export type Dificultad = "fácil" | "media" | "difícil";

export type Ingrediente = {
  nombre: string;
  categoria: string;
  basico: boolean;
  sinonimos: string[];
  /** Precio de referencia por kilo (o litro), de Precios Claros. Solo en la versión de prueba; falta si no hay dato. */
  precioKg?: number;
};

export type Nutricion = {
  kcal: number | null;
  proteinas: number | null;
  grasas: number | null;
  carbohidratos: number | null;
};

export type RecetaResumen = {
  slug: string;
  titulo: string;
  descripcion: string | null;
  categoria: string | null;
  minutos: number | null;
  dificultad: Dificultad | null;
};

export type Receta = RecetaResumen & {
  tecnica: string | null;
  /** Otros aparatos con los que también sale (los tiempos de la ficha son los del principal). */
  aparatosAlt: string[];
  porciones: number | null;
  temperatura: number | null;
  consejo: string | null;
  etiquetas: string[];
  fuente: string | null;
  ingredientes: { texto: string; opcional: boolean }[];
  pasos: string[];
  nutricion: Nutricion | null;
  /** true: estimada con el USDA; false: la trae el libro; null: sin datos. */
  nutricionEstimada: boolean | null;
};

export type Coincidencia = RecetaResumen & {
  coincidencia: number;
  tengo: number;
  necesito: number;
  faltantes: string[];
};

export type FiltrosCocina = {
  maxMinutos?: number | null;
  categoria?: string | null;
  /** Aparato o técnica de cocción: "horno", "sartén", "freidora de aire", etc. */
  tecnica?: string | null;
};

export type PaginaRecetas = { recetas: RecetaResumen[]; total: number };

/** Orden del recetario: mezclado (fijo por receta, para que no queden juntas las parecidas), más rápidas o alfabético. */
export type Orden = "mezcla" | "rapidas" | "az";

/** Lo que usa "sumar rápido": por receta, su tipo y los ingredientes que cuentan para cocinarla. */
export type RecetaIngredientes = { categoria: string | null; ingredientes: string[] };
