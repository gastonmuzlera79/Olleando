import type { Metadata } from "next";
import { redirect } from "next/navigation";
import FormularioClave from "@/componentes/FormularioClave";
import { sesionActual } from "@/lib/sesion";

export const metadata: Metadata = { title: "Contraseña nueva" };

export default async function Clave() {
  if (!(await sesionActual())) redirect("/ingresar");
  return (
    <div className="pila" style={{ maxWidth: 460 }}>
      <h1>Elegí tu contraseña</h1>
      <FormularioClave modo="cambiar" />
    </div>
  );
}
