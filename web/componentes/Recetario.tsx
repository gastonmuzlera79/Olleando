import Link from "next/link";
import TarjetaReceta from "@/componentes/TarjetaReceta";
import { conBase } from "@/lib/rutas";
import { EQUIPOS } from "@/lib/plan";
import { POR_PAGINA, slugCategoria } from "@/lib/texto";
import type { Orden, RecetaResumen } from "@/lib/tipos";

const ORDENES: [Orden, string][] = [
  ["mezcla", "Sugeridas"],
  ["rapidas", "Más rápidas"],
  ["az", "A–Z"],
];

function enlace(q: string, cat: string | null, pagina = 1, orden: Orden = "mezcla", aparato: string | null = null) {
  const p = new URLSearchParams();
  if (q) p.set("q", q);
  if (cat) p.set("cat", cat);
  if (orden !== "mezcla") p.set("orden", orden);
  if (aparato) p.set("aparato", aparato);
  if (pagina > 1) p.set("pagina", String(pagina));
  const s = p.toString();
  return s ? `/recetas?${s}` : "/recetas";
}

type Props = {
  q: string;
  cat: string | null;
  pagina: number;
  orden: Orden;
  aparato: string | null;
  recetas: RecetaResumen[];
  total: number;
  cats: string[];
};

/** Recetario: buscador, categorías con foto, orden y grilla. Lo usan la versión con servidor y la estática. */
export default function Recetario({ q, cat, pagina, orden, aparato, recetas, total, cats }: Props) {
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  return (
    <div className="pila-grande">
      <section className="pila">
        <h1>Recetas</h1>
        <form action={conBase("/recetas")} className="fila" role="search">
          {cat && <input type="hidden" name="cat" value={cat} />}
          {orden !== "mezcla" && <input type="hidden" name="orden" value={orden} />}
          <div style={{ flex: "1 1 280px" }}>
            <label htmlFor="q">Buscar por nombre o ingrediente</label>
            <input id="q" name="q" className="campo" defaultValue={q} key={q} placeholder="Ej.: milanesa, budín, zapallito" />
          </div>
          <div style={{ flex: "0 1 200px" }}>
            <label htmlFor="aparato">Cocinar con</label>
            <select id="aparato" name="aparato" className="campo" defaultValue={aparato ?? ""} key={aparato ?? ""}>
              <option value="">Cualquier aparato</option>
              {EQUIPOS.map((e) => (
                <option key={e} value={e}>
                  {e[0].toUpperCase() + e.slice(1)}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="boton">
            Buscar
          </button>
        </form>
        <nav className="categorias" aria-label="Categorías">
          <Link href={enlace(q, null, 1, orden, aparato)} aria-current={!cat}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={conBase("/platos/general.webp")} alt="" width={720} height={480} loading="lazy" />
            <span>Todas</span>
          </Link>
          {cats.map((c) => (
            <Link key={c} href={enlace(q, c, 1, orden, aparato)} aria-current={cat === c}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={conBase(`/categorias/${slugCategoria(c)}.webp`)} alt="" width={720} height={480} loading="lazy" />
              <span>{c}</span>
            </Link>
          ))}
        </nav>
      </section>

      <section className="pila" aria-live="polite">
        <div className="fila-orden">
          <p className="apagado numeros">
            {total === 0
            ? "No hay recetas que coincidan. Probá con otra palabra o sacá la categoría o el aparato."
              : `${total} recetas${q ? ` para “${q}”` : ""}${cat ? ` en ${cat}` : ""}${aparato ? ` con ${aparato}` : ""}`}
          </p>
          {total > 1 && (
            <nav className="orden" aria-label="Ordenar">
              <span className="apagado">Ordenar:</span>
              {ORDENES.map(([o, nombre]) => (
                <Link key={o} href={enlace(q, cat, 1, o, aparato)} aria-current={orden === o}>
                  {nombre}
                </Link>
              ))}
            </nav>
          )}
        </div>
        <div className="grilla">
          {recetas.map((r) => (
            <TarjetaReceta key={r.slug} receta={r} />
          ))}
        </div>
        {paginas > 1 && (
          <nav className="paginas" aria-label="Páginas">
            {pagina > 1 && (
              <Link className="boton secundario chico" href={enlace(q, cat, pagina - 1, orden, aparato)}>
                Anterior
              </Link>
            )}
            <span className="apagado numeros">
              Página {pagina} de {paginas}
            </span>
            {pagina < paginas && (
              <Link className="boton secundario chico" href={enlace(q, cat, pagina + 1, orden, aparato)}>
                Siguiente
              </Link>
            )}
          </nav>
        )}
      </section>
    </div>
  );
}
