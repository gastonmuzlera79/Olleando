"use client";

import { useActionState } from "react";
import { cambiarClave, recuperarClave } from "@/app/acciones";

/** Pide el mail para recuperar la contraseña, o la contraseña nueva. */
export default function FormularioClave({ modo }: { modo: "pedir" | "cambiar" }) {
  const pedir = modo === "pedir";
  const [estado, accion, enviando] = useActionState(pedir ? recuperarClave : cambiarClave, null);
  return (
    <form action={accion} className="panel pila">
      <div>
        <label htmlFor="dato">{pedir ? "Mail" : "Contraseña nueva (8 caracteres o más)"}</label>
        <input
          id="dato"
          name={pedir ? "email" : "clave"}
          type={pedir ? "email" : "password"}
          className="campo"
          required
          minLength={pedir ? undefined : 8}
          autoComplete={pedir ? "email" : "new-password"}
        />
      </div>
      <button type="submit" className="boton" disabled={enviando}>
        {pedir ? "Mandame el enlace" : "Guardar contraseña"}
      </button>
      {estado && (
        <p className={estado.ok ? "mensaje" : "mensaje error"} role="status">
          {estado.mensaje}
        </p>
      )}
    </form>
  );
}
