import Link from "next/link";
import ReportarComentario from "@/componentes/ReportarComentario";
import FormularioComentario from "@/componentes/FormularioComentario";
import { modoDemo } from "@/lib/config";
import { sesionActual } from "@/lib/sesion";
import { supabaseServidor } from "@/lib/supabase/servidor";

type Fila = {
  id: string;
  texto: string;
  creado_en: string;
  perfiles: { nombre_visible: string | null; nombre_usuario: string } | null;
};

const fecha = (s: string) => new Date(s).toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" });

export default async function Comentarios({ slug }: { slug: string }) {
  if (modoDemo)
    return (
      <section className="panel pila" aria-labelledby="t-com">
        <h3 id="t-com">Comentarios</h3>
        <p className="apagado chico">Esta versión de prueba no tiene cuentas, así que todavía no se puede comentar.</p>
      </section>
    );
  const sb = await supabaseServidor();
  const [sesion, { data }] = await Promise.all([
    sesionActual(),
    sb
      .from("comentarios")
      .select("id,texto,creado_en,perfiles!comentarios_usuario_id_fkey(nombre_visible,nombre_usuario),recetas!inner(slug)")
      .eq("recetas.slug", slug)
      .order("creado_en", { ascending: false })
      .limit(50),
  ]);
  const lista = (data ?? []) as unknown as Fila[];
  return (
    <section className="panel pila" aria-labelledby="t-com">
      <h3 id="t-com">Comentarios</h3>
      {sesion && !sesion.suspendido ? (
        <FormularioComentario slug={slug} />
      ) : (
        <p className="apagado chico">
          {sesion ? "Tu cuenta está suspendida y no puede comentar." : <><Link href="/ingresar">Ingresá</Link> para dejar un comentario.</>}
        </p>
      )}
      {lista.length === 0 ? (
        <p className="apagado chico">Todavía no hay comentarios.</p>
      ) : (
        <ul className="lista-ing">
          {lista.map((c) => (
            <li key={c.id}>
              <p className="chico apagado">
                {c.perfiles?.nombre_visible || c.perfiles?.nombre_usuario || "Anónimo"} · {fecha(c.creado_en)}
              </p>
              <p style={{ whiteSpace: "pre-wrap", margin: 0 }}>{c.texto}</p>
              {sesion && !sesion.suspendido && <ReportarComentario id={c.id} />}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
