import assert from "node:assert/strict";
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
  catalogo: new Map([
    ["pollo", { categoria: "carnes", basico: false }],
    ["arroz", { categoria: "almacén", basico: false }],
    ["huevo", { categoria: "huevos", basico: false }],
    ["sal", { categoria: "almacén", basico: true }],
  ]),
});
const base: Preferencias = { personas: 2, dias: 1, comidas: 1, dieta: "todo", excluir: [] };

test("los básicos y lo que ya tenés no entran en la lista", () => {
  const p = armarPlan(datos([receta("a", [], [ing("pollo", 400), ing("sal", 5), ing("arroz", 200)])]), base, new Set(["arroz"]));
  assert.deepEqual(p.compras.map((c) => c.ingrediente), ["pollo"]);
});

test("las cantidades se escalan por personas y porciones, y se suman", () => {
  const r = receta("a", [], [ing("pollo", 400)], 4); // 4 porciones, 2 personas: la mitad
  const p = armarPlan(datos([r]), { ...base, dias: 2 }, new Set());
  assert.equal(p.compras[0].gramos, 400); // 200 + 200
  assert.equal(p.compras[0].recetas, 2);
});

test("la dieta vegana deja solo recetas veganas", () => {
  const p = armarPlan(datos([receta("a", [], [ing("pollo", 1)]), receta("b", ["vegano"], [ing("arroz", 1)])]), { ...base, dieta: "vegano" }, new Set());
  assert.deepEqual(p.dias[0].comidas.map((c) => c.slug), ["b"]);
});

test("un ingrediente excluido descarta la receta aunque solo aparezca en el texto", () => {
  const sutil = receta("a", [], [{ texto: "1 Huevo batido", ingrediente: null, gramos: null, opcional: true }]);
  const p = armarPlan(datos([sutil, receta("b", [], [ing("arroz", 1)])]), { ...base, excluir: ["huevo"] }, new Set());
  assert.deepEqual(p.dias[0].comidas.map((c) => c.slug), ["b"]);
});

test("no repite recetas mientras haya otras; si no alcanzan, avisa", () => {
  const rs = [receta("a", [], [ing("pollo", 1)]), receta("b", [], [ing("arroz", 1)])];
  const dos = armarPlan(datos(rs), { ...base, dias: 2 }, new Set());
  assert.deepEqual(dos.dias.flatMap((d) => d.comidas.map((c) => c.slug)).sort(), ["a", "b"]);
  assert.equal(dos.avisos.length, 0);
  assert.equal(armarPlan(datos(rs), { ...base, dias: 3 }, new Set()).avisos.length, 1);
});

test("prefiere la receta que reutiliza lo ya comprado", () => {
  const rs = [
    receta("a", [], [ing("pollo", 1)]),
    receta("b", [], [ing("arroz", 1), ing("huevo", 1)]),
    receta("c", [], [ing("pollo", 1), ing("arroz", 1)]),
  ];
  const p = armarPlan(datos(rs), { ...base, dias: 2 }, new Set());
  assert.deepEqual(p.dias.flatMap((d) => d.comidas.map((c) => c.slug)), ["a", "c"]);
});

test("sin recetas posibles devuelve un aviso y ningún día", () => {
  const p = armarPlan(datos([receta("a", [], [ing("pollo", 1)])]), { ...base, dieta: "vegano" }, new Set());
  assert.equal(p.dias.length, 0);
  assert.equal(p.avisos.length, 1);
});

test("las mezclas de condimentos sin ingrediente del catálogo no entran en la lista", () => {
  const r = receta("a", [], [ing("pollo", 400), { texto: "sal y pimienta", ingrediente: null, gramos: null, opcional: false }]);
  assert.deepEqual(armarPlan(datos([r]), base, new Set()).compras.map((c) => c.ingrediente), ["pollo"]);
});
