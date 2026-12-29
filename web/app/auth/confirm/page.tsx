import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { confirmarIngreso } from "@/app/acciones";

export const metadata: Metadata = { title: "Confirmar ingreso", robots: { index: false }, referrer: "no-referrer" };

type Params = Promise<{ token_hash?: string }>;

/**
 * Destino del enlace del mail. El código se canjea recién al apretar el botón: así no lo gastan
 * los antivirus de correo que abren los enlaces antes que la persona.
 */
export default async function Confirmar({ searchParams }: { searchParams: Params }) {
  const { token_hash } = await searchParams;
  if (!token_hash) redirect("/ingresar?error=enlace");
  return (
    <div className="pila" style={{ maxWidth: 460 }}>
      <h1>Confirmar ingreso</h1>
      <p className="apagado">Apretá el botón para entrar a tu cuenta.</p>
      <form action={confirmarIngreso}>
        <input type="hidden" name="token_hash" value={token_hash} />
        <button type="submit" className="boton">
          Entrar
        </button>
      </form>
    </div>
  );
}
