import { modoDemo } from "@/lib/config";
import { supabaseServidor } from "@/lib/supabase/servidor";

/** Consejo armado a partir de los comentarios de la receta. Va aparte del consejo del recetario. */
export default async function ConsejoComunidad({ slug }: { slug: string }) {
  if (modoDemo) return null;
  const sb = await supabaseServidor();
  const { data } = await sb
    .from("consejos_comunidad")
    .select("texto,comentarios_usados,recetas!inner(slug)")
    .eq("recetas.slug", slug)
    .eq("visible", true)
    .maybeSingle();
  if (!data) return null;
  return (
    <p className="consejo">
      <strong>Consejo de la comunidad: </strong>
      {data.texto}
      <span className="apagado chico" style={{ display: "block", marginTop: 4 }}>
        Resumen automático de {data.comentarios_usados} comentarios. Puede tener errores.
      </span>
    </p>
  );
}
