import Link from "next/link";
import { LEYENDA_AAIP, RESPONSABLE } from "@/lib/legal";

/** Información que hay que mostrar antes de pedir el mail (Ley 25.326, art. 6). */
export default function AvisoDatos() {
  return (
    <div className="apagado chico pila">
      <p>
        Responsable: {RESPONSABLE.nombre}, {RESPONSABLE.domicilio}. Usamos tu mail para crear la cuenta y para que
        ingreses; sin él no se puede tener cuenta. Lo tratan Supabase, Vercel y Google, también fuera de Argentina. Podés
        acceder, corregir y borrar tus datos escribiendo a {RESPONSABLE.mail}. Más detalle en la{" "}
        <Link href="/privacidad">política de privacidad</Link>.
      </p>
      <p>{LEYENDA_AAIP}</p>
    </div>
  );
}
