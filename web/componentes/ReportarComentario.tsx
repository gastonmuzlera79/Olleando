"use client";

import { useActionState } from "react";
import { reportarComentario } from "@/app/acciones";

export default function ReportarComentario({ id }: { id: string }) {
  const [estado, accion, enviando] = useActionState(reportarComentario, null);
  return (
    <details className="chico">
      <summary className="apagado" style={{ cursor: "pointer" }}>
        Reportar
      </summary>
      <form action={accion} className="fila" style={{ gap: 6, marginTop: 6 }}>
        <input type="hidden" name="comentario" value={id} />
        <label htmlFor={`motivo-${id}`} className="apagado">
          Motivo
        </label>
        <input id={`motivo-${id}`} name="motivo" className="campo" minLength={3} maxLength={300} required />
        <button type="submit" className="boton chico secundario" disabled={enviando}>
          {enviando ? "Enviando…" : "Enviar"}
        </button>
      </form>
      {estado && (
        <p className={estado.ok ? "mensaje" : "mensaje error"} role="status">
          {estado.mensaje}
        </p>
      )}
    </details>
  );
}
