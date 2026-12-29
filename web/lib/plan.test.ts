import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { armarPlan, type Datos, type Preferencias, type RecetaPlan } from "./plan.ts";

const normalizar = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const ing = (nombre: string, gramos: number | null, opcional = false) => ({ texto: `${nombre} (texto)`, ingrediente: nombre, gramos, opcional });
const receta = (slug: string, etiquetas: string[], ingredientes: RecetaPlan["ingredientes"], porciones = 2): RecetaPlan => ({
  slug, titulo: slug, categoria: "Carnes", minutos: 20, porciones, etiquetas, ingredientes,
});
const datos = (recetas: RecetaPlan[]): Datos => ({
  recetas,
  normalizar,
  preciosDe: { fecha: "2026-12-19", fuente: "prueba", zona: "todo el país" },
  catalogo: new Map([
    ["pollo", { categoria: "pollo", basico: false, precioKg: 5000 }],
    ["arroz", { categoria: "almacén", basico: false }],
    ["huevo", { categoria: "huevos", basico: false }],
    ["carne vacuna", { categoria: "carnes", basico: false }],
    ["merluza", { categoria: "pescados y mariscos", basico: false }],
    ["sal", { categoria: "almacén", basico: true }],
  ]),
});
const base: Preferencias = { personas: 2, dias: 1, comidas: 1, dieta: "todo", excluir: [] };

test("los básicos y lo que ya tenés no entran en la lista", () => {
  const p = armarPlan(datos([receta("a", [], [ing("pollo", 400), ing("sal", 5), ing("arroz", 200)])]), base, new Map([["arroz", null]]));
  assert.deepEqual(p.compras.map((c) => c.ingrediente), ["pollo"]);
});

test("las cantidades se escalan por personas y porciones, y se suman", () => {
  const r = receta("a", [], [ing("pollo", 400)], 4); // 4 porciones, 2 personas: la mitad
  const p = armarPlan(datos([r]), { ...base, dias: 2 }, new Map());
  assert.equal(p.compras[0].gramos, 400); // 200 + 200
  assert.equal(p.compras[0].recetas, 2);
});

test("la dieta vegana deja solo recetas veganas", () => {
  const p = armarPlan(datos([receta("a", [], [ing("pollo", 1)]), receta("b", ["vegano"], [ing("arroz", 1)])]), { ...base, dieta: "vegano" }, new Map());
  assert.deepEqual(p.dias[0].comidas.map((c) => c.slug), ["b"]);
});

test("un ingrediente excluido descarta la receta aunque solo aparezca en el texto", () => {
  const sutil = receta("a", [], [{ texto: "1 Huevo batido", ingrediente: null, gramos: null, opcional: true }]);
  const p = armarPlan(datos([sutil, receta("b", [], [ing("arroz", 1)])]), { ...base, excluir: ["huevo"] }, new Map());
  assert.deepEqual(p.dias[0].comidas.map((c) => c.slug), ["b"]);
});

test("no repite recetas mientras haya otras; si no alcanzan, avisa", () => {
  const rs = [receta("a", [], [ing("pollo", 1)]), receta("b", [], [ing("arroz", 1)])];
  const dos = armarPlan(datos(rs), { ...base, dias: 2 }, new Map());
  assert.deepEqual(dos.dias.flatMap((d) => d.comidas.map((c) => c.slug)).sort(), ["a", "b"]);
  assert.equal(dos.avisos.length, 0);
  assert.equal(armarPlan(datos(rs), { ...base, dias: 3 }, new Map()).avisos.length, 1);
});

test("a igual proteína, prefiere la receta que reutiliza lo ya comprado", () => {
  const rs = [
    receta("a", [], [ing("pollo", 1)]),
    receta("b", [], [ing("pollo", 1), ing("arroz", 1), ing("huevo", 1)]),
    receta("c", [], [ing("pollo", 1), ing("arroz", 1)]),
  ];
  const p = armarPlan(datos(rs), { ...base, dias: 2 }, new Map());
  assert.deepEqual(p.dias.flatMap((d) => d.comidas.map((c) => c.slug)), ["a", "c"]);
});

test("sin recetas posibles devuelve un aviso y ningún día", () => {
  const p = armarPlan(datos([receta("a", [], [ing("pollo", 1)])]), { ...base, dieta: "vegano" }, new Map());
  assert.equal(p.dias.length, 0);
  assert.equal(p.avisos.length, 1);
});

test("las mezclas de condimentos sin ingrediente del catálogo no entran en la lista", () => {
  const r = receta("a", [], [ing("pollo", 400), { texto: "sal y pimienta", ingrediente: null, gramos: null, opcional: false }]);
  assert.deepEqual(armarPlan(datos([r]), base, new Map()).compras.map((c) => c.ingrediente), ["pollo"]);
});

test("la cantidad de la despensa se resta de lo que pide el plan", () => {
  const r = receta("a", [], [ing("pollo", 400)], 2);
  const faltan = (tengo: number | null) => armarPlan(datos([r]), base, new Map([["pollo", tengo]])).compras.map((c) => [c.ingrediente, c.gramos]);
  assert.deepEqual(faltan(150), [["pollo", 250]]);
  assert.deepEqual(faltan(400), []); // alcanza justo
  assert.deepEqual(faltan(null), []); // lo tiene, sin cantidad: alcanza
});

test("si el renglón no tiene cantidad calculable, la despensa no lo saca de la lista", () => {
  const r = receta("a", [], [ing("pollo", null)]);
  const p = armarPlan(datos([r]), base, new Map([["pollo", 500]]));
  assert.deepEqual(p.compras.map((c) => [c.ingrediente, c.gramos, c.incompleto]), [["pollo", null, true]]);
});

test("si la despensa cubre lo calculable, un renglón sin cantidad no deja el ingrediente en la lista", () => {
  const r = receta("a", [], [ing("pollo", 400), ing("pollo", null)]);
  assert.deepEqual(armarPlan(datos([r]), base, new Map([["pollo", 5000]])).compras, []);
  assert.deepEqual(armarPlan(datos([r]), base, new Map([["pollo", 100]])).compras.map((c) => [c.gramos, c.incompleto]), [[300, true]]);
});

test("el costo sale del precio por kilo; lo que no tiene precio queda afuera del total y se cuenta", () => {
  const r = receta("a", [], [ing("pollo", 400), ing("huevo", 100)], 2); // el huevo no tiene precio en este catálogo
  const p = armarPlan(datos([r]), base, new Map());
  assert.equal(p.compras.find((c) => c.ingrediente === "pollo")?.precio, 2000);
  assert.equal(p.compras.find((c) => c.ingrediente === "huevo")?.precio, null);
  assert.equal(p.total, 2000);
  assert.equal(p.sinPrecio, 1);
  assert.equal(p.preciosDe?.fecha, "2026-12-19");
});

test("solo entran recetas que se pueden hacer con el equipo elegido, y las sin cocción siempre", () => {
  const r = (slug: string, tecnica: string) => ({ ...receta(slug, [], [ing("pollo", 100)]), tecnica });
  const rs = [r("freidora", "freidora de aire"), r("horno", "horno"), r("fria", "sin cocción")];
  const hechas = (tecnicas: string[]) =>
    armarPlan(datos(rs), { ...base, dias: 3, tecnicas }, new Map()).dias.flatMap((d) => d.comidas.map((c) => c.slug));
  assert.deepEqual([...new Set(hechas(["horno"]))].sort(), ["fria", "horno"]);
  assert.deepEqual([...new Set(hechas([]))], ["fria"]);
});

test("un aparato alternativo declarado alcanza para que la receta entre", () => {
  const r = (slug: string, aparatosAlt?: string[] | null) =>
    ({ ...receta(slug, [], [ing("pollo", 100)]), tecnica: "freidora de aire", aparatosAlt });
  const rs = [r("con-alt", ["horno", "sartén"]), r("sin-campo"), r("nulo", null), r("vacio", [])];
  const hechas = (tecnicas?: string[]) =>
    [...new Set(armarPlan(datos(rs), { ...base, dias: 4, tecnicas }, new Map()).dias.flatMap((d) => d.comidas.map((c) => c.slug)))].sort();
  assert.deepEqual(hechas(["horno"]), ["con-alt"]);
  assert.deepEqual(hechas(["sartén"]), ["con-alt"]);
  assert.deepEqual(hechas(["olla"]), []);
  assert.deepEqual(hechas([]), []);
  assert.deepEqual(hechas(["freidora de aire"]), ["con-alt", "nulo", "sin-campo", "vacio"]);
  assert.deepEqual(hechas(undefined), ["con-alt", "nulo", "sin-campo", "vacio"]);
});

test("el menú indica a qué aparato adaptar solo si falta el principal", () => {
  const r = { ...receta("a", [], [ing("pollo", 100)]), tecnica: "freidora de aire", aparatosAlt: ["horno", "sartén", "olla"] };
  const adaptar = (tecnicas?: string[]) => armarPlan(datos([r]), { ...base, tecnicas }, new Map()).dias[0].comidas[0].adaptar;
  assert.deepEqual(adaptar(["sartén", "horno"]), { de: "freidora de aire", a: ["horno", "sartén"] });
  assert.equal(adaptar(["horno", "freidora de aire"]), null);
  assert.equal(adaptar(undefined), null);
});

test("un postre no entra como plato principal aunque su categoría sí", () => {
  const p = armarPlan(datos([receta("flan", ["postres"], [ing("huevo", 100)]), receta("guiso", [], [ing("arroz", 100)])]), { ...base, dias: 2 }, new Map());
  assert.deepEqual([...new Set(p.dias.flatMap((d) => d.comidas.map((c) => c.slug)))], ["guiso"]);
});

test("las excluidas del plan existen en el recetario y no se repiten", () => {
  const leer = (ruta: string) => JSON.parse(readFileSync(new URL(ruta, import.meta.url), "utf8"));
  const slugs = new Set((leer("../datos/demo.json").recetas as { slug: string }[]).map((r) => r.slug));
  const excluidas = Object.values(leer("../datos/excluidas-plan.json") as Record<string, string[]>).flat();
  assert.deepEqual(excluidas.filter((s) => !slugs.has(s)), []);
  assert.equal(new Set(excluidas).size, excluidas.length);
});

test("alterna la proteína aunque eso sume ingredientes a la compra", () => {
  const rs = [
    receta("carne1", [], [ing("carne vacuna", 400)]),
    receta("carne2", [], [ing("carne vacuna", 400)]),
    receta("carne3", [], [ing("carne vacuna", 400)]),
    receta("pollo", [], [ing("pollo", 400), ing("arroz", 100)]),
    receta("pescado", [], [ing("merluza", 400), ing("arroz", 100), ing("huevo", 50)]),
  ];
  const p = armarPlan(datos(rs), { ...base, dias: 5 }, new Map());
  assert.deepEqual(p.dias.map((d) => d.comidas[0].slug), ["carne1", "pollo", "pescado", "carne2", "carne3"]);
});

test("la proteína de un plato es la que más pesa", () => {
  const rs = [
    receta("a", [], [ing("carne vacuna", 400)]),
    receta("envuelto", [], [ing("carne vacuna", 50), ing("pollo", 400)]),
    receta("c", [], [ing("carne vacuna", 400), ing("arroz", 100)]),
  ];
  const p = armarPlan(datos(rs), { ...base, dias: 3 }, new Map());
  assert.deepEqual(p.dias.map((d) => d.comidas[0].slug), ["a", "envuelto", "c"]);
});
