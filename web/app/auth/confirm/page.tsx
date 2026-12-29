import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { confirmarIngreso } from "@/app/acciones";

export const metadata: Metadata = { title: "Confirmar ingreso", robots: { index: false }, referrer: "no-referrer" };

type Params = Promise<{ token_hash?: string; type?: string }>;

/**
 * Destino del enlace del mail. El código se canjea recién al apretar el botón: así no lo gastan
 * los antivirus de correo que abren los enlaces antes que la persona.
 */
export default async function Confirmar({ searchParams }: { searchParams: Params }) {
  const { token_hash, type } = await searchParams;
  if (!token_hash) redirect("/ingresar?error=enlace");
  return (
    <div className="pila" style={{ maxWidth: 460 }}>
      <h1>{type === "recovery" ? "Elegir contraseña" : "Confirmar cuenta"}</h1>
      <p className="apagado">Apretá el botón para seguir.</p>
      <form action={confirmarIngreso}>
        <input type="hidden" name="token_hash" value={token_hash} />
        <input type="hidden" name="type" value={type === "recovery" ? "recovery" : "email"} />
        <button type="submit" className="boton">
          Seguir
        </button>
      </form>
    </div>
  );
}
