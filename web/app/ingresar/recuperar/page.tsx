import type { Metadata } from "next";
import FormularioClave from "@/componentes/FormularioClave";

export const metadata: Metadata = { title: "Recuperar contraseña" };

export default function Recuperar() {
  return (
    <div className="pila" style={{ maxWidth: 460 }}>
      <h1>Recuperar contraseña</h1>
      <p className="apagado">Escribí tu mail y te mandamos un enlace para elegir una nueva.</p>
      <FormularioClave modo="pedir" />
    </div>
  );
}
