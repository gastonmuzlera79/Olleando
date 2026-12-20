"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { modoDemo, sitioUrl } from "@/lib/config";
import { queCocino } from "@/lib/datos";
import { huellaIp } from "@/lib/ip";
import { idsIngredientes } from "@/lib/datos/supabase";
import { supabaseServidor } from "@/lib/supabase/servidor";
import type { Coincidencia, FiltrosCocina } from "@/lib/tipos";

export async function buscarConDespensa(nombres: string[], filtros: FiltrosCocina): Promise<Coincidencia[]> {
  const limpios = nombres.map((n) => n.trim()).filter(Boolean).slice(0, 60);
  if (!limpios.length) return [];
  return queCocino(limpios, filtros);
}

/** Guarda la despensa de quien ingresó. En modo demo la despensa vive en el navegador. */
export async function guardarDespensa(nombres: string[]): Promise<{ ok: boolean; mensaje: string }> {
  if (modoDemo) return { ok: false, mensaje: "En la demo la despensa se guarda solo en este navegador." };
  const sb = await supabaseServidor();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return { ok: false, mensaje: "Ingresá para guardar tu despensa en tu cuenta." };
  const ids = await idsIngredientes(nombres);
  const { error: errorBorrar } = await sb.from("despensa").delete().eq("usuario_id", user.id);
  if (errorBorrar) return { ok: false, mensaje: "No se pudo actualizar la despensa. Probá de nuevo." };
  if (ids.length) {
    const { error } = await sb.from("despensa").insert(ids.map((id) => ({ usuario_id: user.id, ingrediente_id: id })));
    if (error) return { ok: false, mensaje: "No se pudo guardar la despensa. Probá de nuevo." };
  }
  return { ok: true, mensaje: `Despensa guardada: ${ids.length} ingredientes.` };
}

export async function ingresar(_: unknown, datos: FormData): Promise<{ mensaje: string; ok: boolean }> {
  if (modoDemo) return { ok: false, mensaje: "La demo no tiene cuentas. El ingreso se activa al conectar la base." };
  const email = String(datos.get("email") ?? "").trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, mensaje: "Revisá el mail: parece incompleto." };
  const sb = await supabaseServidor();
  const { error } = await sb.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${sitioUrl}/auth/callback` },
  });
  if (error) return { ok: false, mensaje: "No pudimos mandar el enlace. Esperá un minuto y probá otra vez." };
  return { ok: true, mensaje: `Te mandamos un enlace a ${email}. Abrilo desde este mismo dispositivo.` };
}

export async function salir() {
  if (!modoDemo) {
    const sb = await supabaseServidor();
    await sb.auth.signOut();
  }
  revalidatePath("/", "layout");
  redirect("/");
}

/** Cuenta esta acción contra el límite diario de la IP. Devuelve el mensaje a mostrar si no hay cupo, o null. */
async function limitePorIp(sb: Awaited<ReturnType<typeof supabaseServidor>>, clave: "comentarios" | "reportes") {
  const huella = await huellaIp();
  if (!huella) return null;
  const { error } = await sb.rpc("registrar_uso_ip", { p_clave: clave, p_ip_hash: huella });
  if (!error) return null;
  // P0001: el límite diario, cuyo mensaje ya está redactado para mostrarse.
  return error.code === "P0001" ? error.message : "No se pudo completar la acción. Probá de nuevo.";
}

/** Publica un comentario en una receta. La base vuelve a controlar permisos, largo y límite diario. */
export async function comentar(_: unknown, datos: FormData): Promise<{ ok: boolean; mensaje: string }> {
  if (modoDemo) return { ok: false, mensaje: "La demo no tiene comentarios. Se activan al conectar la base." };
  const texto = String(datos.get("texto") ?? "").trim();
  const slug = String(datos.get("slug") ?? "");
  if (!texto || texto.length > 2000) return { ok: false, mensaje: "El comentario tiene que tener entre 1 y 2000 caracteres." };
  const sb = await supabaseServidor();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return { ok: false, mensaje: "Ingresá para comentar." };
  const { data: receta } = await sb.from("recetas").select("id").eq("slug", slug).eq("estado", "publicada").maybeSingle();
  if (!receta) return { ok: false, mensaje: "No encontramos la receta." };
  const sinCupo = await limitePorIp(sb, "comentarios");
  if (sinCupo) return { ok: false, mensaje: sinCupo };
  const { error } = await sb.from("comentarios").insert({ receta_id: receta.id, usuario_id: user.id, texto });
  // P0001: el límite diario, cuyo mensaje ya está redactado para mostrarse.
  if (error) return { ok: false, mensaje: error.code === "P0001" ? error.message : "No se pudo publicar el comentario. Probá de nuevo." };
  revalidatePath(`/recetas/${slug}`);
  return { ok: true, mensaje: "Comentario publicado." };
}

/** Reporta un comentario. Un mismo usuario no puede tener dos reportes abiertos sobre el mismo comentario. */
export async function reportarComentario(_: unknown, datos: FormData): Promise<{ ok: boolean; mensaje: string }> {
  if (modoDemo) return { ok: false, mensaje: "La demo no tiene cuentas." };
  const motivo = String(datos.get("motivo") ?? "").trim();
  const comentario = String(datos.get("comentario") ?? "");
  if (motivo.length < 3 || motivo.length > 300) return { ok: false, mensaje: "Contanos el motivo en pocas palabras (entre 3 y 300 caracteres)." };
  const sb = await supabaseServidor();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return { ok: false, mensaje: "Ingresá para reportar." };
  const { data: previo } = await sb
    .from("reportes")
    .select("id")
    .eq("usuario_id", user.id)
    .eq("comentario_id", comentario)
    .eq("estado", "abierto")
    .maybeSingle();
  if (previo) return { ok: true, mensaje: "Ya reportaste este comentario. Lo va a revisar el equipo." };
  const sinCupo = await limitePorIp(sb, "reportes");
  if (sinCupo) return { ok: false, mensaje: sinCupo };
  const { error } = await sb.from("reportes").insert({ usuario_id: user.id, comentario_id: comentario, motivo });
  // P0001: el límite diario, cuyo mensaje ya está redactado para mostrarse.
  if (error) return { ok: false, mensaje: error.code === "P0001" ? error.message : "No se pudo enviar el reporte. Probá de nuevo." };
  return { ok: true, mensaje: "Gracias. El equipo lo va a revisar." };
}
