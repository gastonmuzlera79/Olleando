"use client";

import Link from "next/link";
import { useActionState } from "react";
import { ingresar } from "@/app/acciones";

export default function FormularioIngreso() {
  const [estado, accion, enviando] = useActionState(ingresar, null);
  return (
    <form action={accion} className="panel pila">
      <div>
        <label htmlFor="email">Mail</label>
        <input id="email" name="email" type="email" className="campo" required autoComplete="email" />
      </div>
      <div>
        <label htmlFor="clave">Contraseña</label>
        <input id="clave" name="clave" type="password" className="campo" required autoComplete="current-password" />
      </div>
      <div className="fila">
        <button type="submit" name="modo" value="entrar" className="boton" disabled={enviando}>
          Ingresar
        </button>
        <button type="submit" name="modo" value="crear" className="boton secundario" disabled={enviando}>
          Crear cuenta
        </button>
      </div>
      {estado && (
        <p className={estado.ok ? "mensaje" : "mensaje error"} role="status">
          {estado.mensaje}
        </p>
      )}
      <Link href="/ingresar/recuperar">Olvidé mi contraseña</Link>
    </form>
  );
}
