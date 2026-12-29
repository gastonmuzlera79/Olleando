import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { aceptarPrivacidad } from "@/app/acciones";
import { VERSION_PRIVACIDAD } from "@/lib/legal";
import { sesionActual } from "@/lib/sesion";
import { supabaseServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Tus datos" };

type Params = Promise<{ error?: string }>;

export default async function Consentimiento({ searchParams }: { searchParams: Params }) {
  const sesion = await sesionActual();
  if (!sesion) redirect("/ingresar");
  const sb = await supabaseServidor();
  const { data } = await sb
    .from("consentimientos")
    .select("version")
    .eq("usuario_id", sesion.id)
    .eq("version", VERSION_PRIVACIDAD)
    .maybeSingle();
  if (data) redirect("/");
  const { error } = await searchParams;
  return (
    <div className="pila" style={{ maxWidth: 460 }}>
      <h1>Antes de seguir</h1>
      <p className="apagado">Necesitamos tu consentimiento para guardar tus datos. Se pide una sola vez.</p>
      {error && (
        <p className="mensaje error" role="alert">
          No pudimos guardarlo. Marcá la casilla y probá otra vez.
        </p>
      )}
      <form action={aceptarPrivacidad} className="panel pila">
        <label>
          <input type="checkbox" name="acepto" required /> Acepto la{" "}
          <Link href="/privacidad" target="_blank">
            política de privacidad
          </Link>
          , el tratamiento de mis datos y su transferencia a proveedores fuera de Argentina.
        </label>
        <button type="submit" className="boton">
          Aceptar y seguir
        </button>
      </form>
      <p className="apagado chico">Si no querés aceptar, usá “Salir”, arriba.</p>
    </div>
  );
}
