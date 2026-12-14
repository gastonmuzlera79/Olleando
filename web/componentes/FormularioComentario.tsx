"use client";

import { useActionState, useEffect, useRef } from "react";
import { comentar } from "@/app/acciones";

export default function FormularioComentario({ slug }: { slug: string }) {
  const [estado, accion, enviando] = useActionState(comentar, null);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (estado?.ok) form.current?.reset();
  }, [estado]);
  return (
    <form ref={form} action={accion} className="pila" style={{ gap: 8 }}>
      <input type="hidden" name="slug" value={slug} />
      <label htmlFor="texto">Tu comentario</label>
      <textarea id="texto" name="texto" className="campo" rows={3} maxLength={2000} required />
      <div>
        <button type="submit" className="boton" disabled={enviando}>
          {enviando ? "Publicando…" : "Comentar"}
        </button>
      </div>
      {estado && (
        <p className={estado.ok ? "mensaje" : "mensaje error"} role="status">
          {estado.mensaje}
        </p>
      )}
    </form>
  );
}
