import type { Metadata } from "next";
import AvisoDatos from "@/componentes/AvisoDatos";
import FormularioIngreso from "@/componentes/FormularioIngreso";
import { modoDemo } from "@/lib/config";

export const metadata: Metadata = { title: "Ingresar" };

type Params = Promise<{ error?: string }>;

export default async function Ingresar({ searchParams }: { searchParams: Params }) {
  const { error } = await searchParams;
  return (
    <div className="pila" style={{ maxWidth: 460 }}>
      <h1>Ingresar</h1>
      <p className="apagado">Entrá con tu mail y contraseña. Si es la primera vez, completalos y tocá “Crear cuenta”.</p>
      {error === "enlace" && (
        <p className="mensaje error" role="alert">
          El enlace venció o ya se usó. Pedí uno nuevo.
        </p>
      )}
      {modoDemo ? (
        <p className="mensaje">La versión de prueba no tiene cuentas. El ingreso se activa al conectar la base.</p>
      ) : (
        <>
          <FormularioIngreso />
          <AvisoDatos />
        </>
      )}
    </div>
  );
}
