"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { modoDemo } from "@/lib/config";
import { queCocino } from "@/lib/datos";
import { huellaIp } from "@/lib/ip";
import { VERSION_PRIVACIDAD } from "@/lib/legal";
import { planificar } from "@/lib/datos/demo";
import { idsIngredientes } from "@/lib/datos/supabase";
import { EQUIPOS, type Dieta, type Plan } from "@/lib/plan";
import { supabaseServicio } from "@/lib/supabase/servicio";
import { supabaseServidor } from "@/lib/supabase/servidor";
import type { Coincidencia, FiltrosCocina } from "@/lib/tipos";

export async function buscarConDespensa(nombres: string[], filtros: FiltrosCocina): Promise<Coincidencia[]> {
  const limpios = nombres.map((n) => n.trim()).filter(Boolean).slice(0, 60);
  if (!limpios.length) return [];
  return queCocino(limpios, filtros);
}

/** Cuenta una vista de ficha para las métricas del panel. Sin datos personales; si falla, la ficha se muestra igual. */
export async function registrarVista(slug: string): Promise<void> {
  if (modoDemo) return;
  try {
    const sb = await supabaseServidor();
    await sb.from("eventos").insert({ tipo: "receta_vista", datos: { slug } });
  } catch {
    /* las métricas no deben romper la ficha */
  }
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

const entero = (v: unknown, min: number, max: number, def: number) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
};

/**
 * Arma el menú del período y la lista de compras. Usa el recetario empaquetado en la web (datos/demo.json),
 * que es el mismo que está cargado en la base. Las recetas que suban usuarios no entran en el plan.
 */
export async function armarPlanDeComidas(
  datos: { personas: number; dias: number; comidas: number; dieta: string; excluir: string[]; tecnicas: string[] },
  despensa: { nombre: string; gramos: number | null }[],
): Promise<{ ok: true; plan: Plan } | { ok: false; mensaje: string }> {
  const dieta: Dieta = datos.dieta === "vegano" || datos.dieta === "vegetariano" ? datos.dieta : "todo";
  const plan = planificar(
    {
      personas: entero(datos.personas, 1, 12, 2),
      dias: entero(datos.dias, 1, 31, 7),
      comidas: entero(datos.comidas, 1, 2, 1) as 1 | 2,
      dieta,
      excluir: datos.excluir.map((e) => String(e).trim().slice(0, 40)).filter(Boolean).slice(0, 20),
      tecnicas: EQUIPOS.filter((e) => datos.tecnicas.includes(e)),
    },
    despensa.slice(0, 300).map((d) => ({
      nombre: String(d.nombre).slice(0, 80),
      gramos: d.gramos != null && Number.isFinite(Number(d.gramos)) && Number(d.gramos) >= 0 ? Math.min(Number(d.gramos), 1e6) : null,
    })),
  );
  return { ok: true, plan };
}

const MAIL_VALIDO = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const LARGO_CLAVE = 8;
type Respuesta = { mensaje: string; ok: boolean };

const falla = (mensaje: string): Respuesta => ({ ok: false, mensaje });

function fallaDeAuth(accion: string, error: { status?: number; code?: string }): Respuesta {
  console.error(`Falló ${accion}:`, error.status, error.code);
  if (error.code === "weak_password") return falla("Esa contraseña es muy fácil de adivinar. Probá con otra.");
  return falla("No pudimos completar el pedido. Probá de nuevo en unos minutos; si sigue igual, la falla es nuestra.");
}

/** Ingresar o crear la cuenta, según el botón apretado. */
export async function ingresar(_: unknown, datos: FormData): Promise<Respuesta> {
  if (modoDemo) return falla("La demo no tiene cuentas. El ingreso se activa al conectar la base.");
  const email = String(datos.get("email") ?? "").trim();
  const password = String(datos.get("clave") ?? "");
  if (!MAIL_VALIDO.test(email)) return falla("Revisá el mail: parece incompleto.");
  const sb = await supabaseServidor();

  if (datos.get("modo") === "crear") {
    if (password.length < LARGO_CLAVE) return falla(`La contraseña tiene que tener al menos ${LARGO_CLAVE} caracteres.`);
    const { error } = await sb.auth.signUp({ email, password });
    if (error) return fallaDeAuth("el registro", error);
    // Supabase responde igual si el mail ya tenía cuenta, para no revelar quién está registrado.
    return {
      ok: true,
      mensaje: `Te mandamos un mail a ${email} para confirmar la cuenta. Si no llega y ya tenías una, usá “Olvidé mi contraseña”.`,
    };
  }

  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (error?.code === "invalid_credentials") return falla("El mail o la contraseña no coinciden.");
  if (error?.code === "email_not_confirmed") return falla("Falta confirmar la cuenta: abrí el mail que te mandamos.");
  if (error) return fallaDeAuth("el ingreso", error);
  revalidatePath("/", "layout");
  // El redirect de una acción no pasa por el middleware; /consentimiento sigue de largo si ya aceptó.
  redirect("/consentimiento");
}

export async function recuperarClave(_: unknown, datos: FormData): Promise<Respuesta> {
  if (modoDemo) return falla("La demo no tiene cuentas.");
  const email = String(datos.get("email") ?? "").trim();
  if (!MAIL_VALIDO.test(email)) return falla("Revisá el mail: parece incompleto.");
  const sb = await supabaseServidor();
  const { error } = await sb.auth.resetPasswordForEmail(email);
  if (error) return fallaDeAuth("el pedido de contraseña", error);
  return { ok: true, mensaje: `Si ${email} tiene cuenta, le mandamos un enlace para elegir la contraseña.` };
}

export async function cambiarClave(_: unknown, datos: FormData): Promise<Respuesta> {
  if (modoDemo) return falla("La demo no tiene cuentas.");
  const password = String(datos.get("clave") ?? "");
  if (password.length < LARGO_CLAVE) return falla(`La contraseña tiene que tener al menos ${LARGO_CLAVE} caracteres.`);
  const sb = await supabaseServidor();
  const { error } = await sb.auth.updateUser({ password });
  if (error?.code === "same_password") return falla("Tiene que ser distinta de la anterior.");
  if (error) return fallaDeAuth("el cambio de contraseña", error);
  redirect("/consentimiento");
}

/** Canjea el código del mail por una sesión. Sirve aunque el enlace se abra en otro dispositivo. */
export async function confirmarIngreso(datos: FormData) {
  if (modoDemo) redirect("/ingresar");
  const sb = await supabaseServidor();
  const recuperacion = datos.get("type") === "recovery";
  const { error } = await sb.auth.verifyOtp({
    type: recuperacion ? "recovery" : "email",
    token_hash: String(datos.get("token_hash") ?? ""),
  });
  if (error) redirect("/ingresar?error=enlace");
  revalidatePath("/", "layout");
  redirect(recuperacion ? "/clave" : "/consentimiento");
}

export async function aceptarPrivacidad(datos: FormData) {
  if (modoDemo) redirect("/");
  const sb = await supabaseServidor();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) redirect("/ingresar");
  if (datos.get("acepto") !== "on") redirect("/consentimiento?error=1");
  const { error } = await sb.from("consentimientos").insert({ usuario_id: user.id, version: VERSION_PRIVACIDAD });
  // 23505: ya estaba registrado (doble envío).
  if (error && error.code !== "23505") redirect("/consentimiento?error=1");
  revalidatePath("/", "layout");
  redirect("/");
}

export async function salir() {
  if (!modoDemo) {
    const sb = await supabaseServidor();
    await sb.auth.signOut();
  }
  revalidatePath("/", "layout");
  redirect("/");
}

/** Llama a una función que solo service_role puede ejecutar. El usuario sale de la sesión verificada, la IP de los encabezados del servidor. */
async function publicar(
  funcion: "publicar_comentario" | "publicar_reporte",
  args: Record<string, string>,
  falla: string,
): Promise<string | null> {
  try {
    const { error } = await supabaseServicio().rpc(funcion, { ...args, p_ip_hash: await huellaIp() });
    if (!error) return null;
    // P0001: mensajes de la base ya redactados para mostrarse (límites, cuenta suspendida, datos).
    return error.code === "P0001" ? error.message : falla;
  } catch {
    return falla;
  }
}

/** Publica un comentario en una receta. La base valida cuenta, largo, receta publicada y límites. */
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
  const falla = await publicar(
    "publicar_comentario",
    { p_usuario: user.id, p_receta: receta.id, p_texto: texto },
    "No se pudo publicar el comentario. Probá de nuevo.",
  );
  if (falla) return { ok: false, mensaje: falla };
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
  const falla = await publicar(
    "publicar_reporte",
    { p_usuario: user.id, p_comentario: comentario, p_motivo: motivo },
    "No se pudo enviar el reporte. Probá de nuevo.",
  );
  if (falla) return { ok: false, mensaje: falla };
  return { ok: true, mensaje: "Gracias. El equipo lo va a revisar." };
}
