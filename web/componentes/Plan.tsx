"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { armarPlanDeComidas } from "@/app/acciones";
import { CLAVE_CANTIDADES, CLAVE_DESPENSA } from "@/lib/despensaLocal";
import { EQUIPOS, type Plan as PlanArmado } from "@/lib/plan";
import { minutosTexto } from "@/lib/texto";

function despensaLocal(): { nombre: string; gramos: number | null }[] {
  try {
    const nombres = JSON.parse(localStorage.getItem(CLAVE_DESPENSA) ?? "[]");
    const cant = JSON.parse(localStorage.getItem(CLAVE_CANTIDADES) ?? "{}");
    if (!Array.isArray(nombres)) return [];
    return nombres
      .filter((x): x is string => typeof x === "string")
      .map((nombre) => ({ nombre, gramos: typeof cant?.[nombre] === "number" ? cant[nombre] : null }));
  } catch {
    return [];
  }
}

const pesos = (n: number) => new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(n);

function cantidad(g: number | null, incompleto: boolean) {
  if (g == null) return "cantidad a ojo";
  const t = g >= 1000 ? `${(g / 1000).toLocaleString("es-AR", { maximumFractionDigits: 1 })} kg` : `${Math.max(10, Math.round(g / 10) * 10)} g`;
  return incompleto ? `${t} o más` : `≈ ${t}`;
}

export default function Plan() {
  const [personas, setPersonas] = useState("2");
  const [dias, setDias] = useState("7");
  const [comidas, setComidas] = useState("1");
  const [dieta, setDieta] = useState("todo");
  const [excluir, setExcluir] = useState("");
  const [equipos, setEquipos] = useState<string[]>(EQUIPOS);
  const [presupuesto, setPresupuesto] = useState("");
  const [plan, setPlan] = useState<PlanArmado | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [armando, empezar] = useTransition();

  function armar(ev: React.FormEvent) {
    ev.preventDefault();
    setError(null);
    empezar(async () => {
      try {
        const r = await armarPlanDeComidas(
          {
            personas: Number(personas),
            dias: Number(dias),
            comidas: Number(comidas),
            dieta,
            excluir: excluir.split(",").map((e) => e.trim()).filter(Boolean),
            tecnicas: equipos,
          },
          despensaLocal(),
        );
        if (r.ok) setPlan(r.plan);
        else {
          setPlan(null);
          setError(r.mensaje);
        }
      } catch {
        setError("No pudimos armar el plan. Revisá la conexión y probá de nuevo.");
      }
    });
  }

  const porCategoria = new Map<string, PlanArmado["compras"]>();
  for (const c of plan?.compras ?? []) porCategoria.set(c.categoria, [...(porCategoria.get(c.categoria) ?? []), c]);

  return (
    <div className="pila-grande">
      <form className="panel pila" onSubmit={armar} aria-labelledby="titulo-encuesta">
        <h2 id="titulo-encuesta">Tu pedido</h2>
        <div className="fila">
          <div className="pila" style={{ gap: 6 }}>
            <label htmlFor="personas">Personas</label>
            <input id="personas" className="campo" type="number" min={1} max={12} value={personas} onChange={(e) => setPersonas(e.target.value)} />
          </div>
          <div className="pila" style={{ gap: 6 }}>
            <label htmlFor="dias">Período</label>
            <select id="dias" className="campo" value={dias} onChange={(e) => setDias(e.target.value)}>
              <option value="7">Una semana</option>
              <option value="15">Quince días</option>
              <option value="30">Un mes</option>
            </select>
          </div>
          <div className="pila" style={{ gap: 6 }}>
            <label htmlFor="comidas">Comidas por día</label>
            <select id="comidas" className="campo" value={comidas} onChange={(e) => setComidas(e.target.value)}>
              <option value="1">Una (almuerzo)</option>
              <option value="2">Dos (almuerzo y cena)</option>
            </select>
          </div>
          <div className="pila" style={{ gap: 6 }}>
            <label htmlFor="dieta">Dieta</label>
            <select id="dieta" className="campo" value={dieta} onChange={(e) => setDieta(e.target.value)}>
              <option value="todo">Como de todo</option>
              <option value="vegetariano">Vegetariana</option>
              <option value="vegano">Vegana</option>
            </select>
          </div>
        </div>
        <div className="pila" style={{ gap: 6 }}>
          <label htmlFor="excluir">Alergias o cosas que no comen (separadas por coma)</label>
          <input id="excluir" className="campo" value={excluir} onChange={(e) => setExcluir(e.target.value)} placeholder="Ej.: maní, camarones, hongos" />
          <p className="apagado chico">
            Sacamos toda receta que mencione esas palabras. Revisá igual los ingredientes de cada plato: si tenés una
            alergia o celiaquía, esto no reemplaza la consulta con tu médico.
          </p>
        </div>
        <fieldset className="pila" style={{ gap: 6, border: 0, padding: 0, margin: 0 }}>
          <legend>Con qué cocinás</legend>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 16px" }}>
            {EQUIPOS.map((e) => (
              <label key={e} style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <input
                  type="checkbox"
                  checked={equipos.includes(e)}
                  onChange={(ev) => setEquipos(ev.target.checked ? [...equipos, e] : equipos.filter((x) => x !== e))}
                />
                {e[0].toUpperCase() + e.slice(1)}
              </label>
            ))}
          </div>
          <p className="apagado chico">Las recetas sin cocción entran siempre. Los tiempos de cada receta son para su aparato principal: si usás otro, ajustalos.</p>
        </fieldset>
        <div className="pila" style={{ gap: 6, maxWidth: 320 }}>
          <label htmlFor="presupuesto">Presupuesto para la compra, en pesos (opcional)</label>
          <input id="presupuesto" className="campo" type="number" min={0} step={1000} value={presupuesto} onChange={(e) => setPresupuesto(e.target.value)} />
        </div>
        <div>
          <button className="boton" type="submit" disabled={armando}>
            {armando ? "Armando…" : "Armar mi plan"}
          </button>
        </div>
        {error && <p role="alert" style={{ color: "var(--falta)" }}>{error}</p>}
      </form>

      {plan && (
        <>
          {plan.avisos.map((a) => (
            <p key={a} className="panel" role="status">{a}</p>
          ))}
          {plan.dias.length > 0 && (
            <section className="pila" aria-labelledby="titulo-menu">
              <h2 id="titulo-menu">Menú</h2>
              <ol className="pila" style={{ listStyle: "none", padding: 0, margin: 0, gap: 8 }}>
                {plan.dias.map((d) => (
                  <li key={d.dia} className="panel">
                    <strong>Día {d.dia}</strong>
                    <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>
                      {d.comidas.map((c, i) => (
                        <li key={`${c.slug}-${i}`}>
                          <Link href={`/recetas/${c.slug}`}>{c.titulo}</Link>
                          {c.minutos ? (
                            <span className="apagado">
                              {" "}· {minutosTexto(c.minutos)}
                              {c.adaptar && ` en ${c.adaptar.de}`}
                            </span>
                          ) : null}
                          {c.adaptar && <strong className="chico"> · Adaptar a {c.adaptar.a.join(" o ")}</strong>}
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
            </section>
          )}
          {plan.dias.length > 0 && (
            <section className="pila" aria-labelledby="titulo-compras">
              <h2 id="titulo-compras">Lista de compras</h2>
              <p className="apagado chico">
                Lo que ya tenés en tu despensa no aparece, y se da por hecho que alcanza. Las cantidades son
                aproximadas y están calculadas para las personas que indicaste. Sal, aceite, pimienta y las mezclas de
                condimentos no se cuentan: se da por hecho que los tenés.
              </p>
              {plan.total > 0 && <Costo plan={plan} presupuesto={Number(presupuesto) || 0} />}
              {porCategoria.size === 0 && <p>No te falta nada: con tu despensa alcanza.</p>}
              {[...porCategoria].map(([categoria, items]) => (
                <div key={categoria} className="panel pila" style={{ gap: 6 }}>
                  <strong>{categoria.charAt(0).toUpperCase() + categoria.slice(1)}</strong>
                  <ul style={{ margin: 0, paddingLeft: 18 }}>
                    {items.map((c) => (
                      <li key={c.ingrediente}>
                        {c.ingrediente} <span className="apagado">
                          · {cantidad(c.gramos, c.incompleto)}
                          {c.precio != null && <> · {c.incompleto ? "más de " : ""}{pesos(c.precio)}</>} · {c.recetas} {c.recetas === 1 ? "receta" : "recetas"}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </section>
          )}
        </>
      )}
    </div>
  );
}

function Costo({ plan, presupuesto }: { plan: PlanArmado; presupuesto: number }) {
  const de = plan.preciosDe;
  const pasado = presupuesto > 0 && plan.total > presupuesto;
  return (
    <div className="panel pila" style={{ gap: 6 }} role="status">
      <strong>
        Costo estimado: {pesos(plan.total)}
        {plan.sinPrecio > 0 && ` (sin contar ${plan.sinPrecio} ${plan.sinPrecio === 1 ? "ingrediente sin precio" : "ingredientes sin precio"})`}
      </strong>
      {presupuesto > 0 && (
        <p style={pasado ? { color: "var(--falta)" } : undefined}>
          {pasado
            ? `Te pasás ${pesos(plan.total - presupuesto)} de tu presupuesto de ${pesos(presupuesto)}. El menú no se ajusta solo al presupuesto: probá con menos días o con otra dieta.`
            : `Entra en tu presupuesto de ${pesos(presupuesto)}.`}
        </p>
      )}
      {de && (
        <p className="apagado chico">
          Precios de referencia de {new Date(`${de.fecha}T12:00:00`).toLocaleDateString("es-AR")} ({de.zona}), de{" "}
          <a href="https://www.preciosclaros.gob.ar" target="_blank" rel="noreferrer">Precios Claros</a>. Son estimados de las opciones más
          económicas, no de un supermercado en particular: se calculan por kilo, sin redondear al tamaño del envase, y los precios cambian.
        </p>
      )}
    </div>
  );
}
