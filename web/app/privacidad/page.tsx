import type { Metadata } from "next";
import { LEYENDA_AAIP, RESPONSABLE, VERSION_PRIVACIDAD } from "@/lib/legal";

export const metadata: Metadata = { title: "Política de privacidad" };

export default function Privacidad() {
  return (
    <article className="pila" style={{ maxWidth: 680 }}>
      <h1>Política de privacidad</h1>
      <p className="apagado">Versión {VERSION_PRIVACIDAD}. Se rige por la Ley 25.326 de Protección de los Datos Personales.</p>

      <h2>Responsable</h2>
      <p>
        El responsable de la base de datos es {RESPONSABLE.nombre}, CUIT/CUIL {RESPONSABLE.cuit}, con domicilio en{" "}
        {RESPONSABLE.domicilio}. Contacto por datos personales: {RESPONSABLE.mail}.
      </p>

      <h2>Qué datos tratamos y para qué</h2>
      <ul>
        <li>Mail y contraseña: crear tu cuenta e ingresar. La contraseña se guarda cifrada y no la podemos ver. Son obligatorios para tener cuenta.</li>
        <li>Nombre de usuario y nombre visible: identificarte en recetas y comentarios. El visible puede ser un apodo.</li>
        <li>Despensa: sugerirte recetas. Es opcional.</li>
        <li>Recetas, comentarios, puntajes y reportes que cargues: mostrarlos y moderarlos. Son opcionales.</li>
        <li>Búsquedas y recetas vistas: mejorar el recetario y medir el uso.</li>
        <li>Una huella irreversible de tu dirección IP, al comentar o reportar: frenar el abuso.</li>
      </ul>
      <p>Si no das un dato obligatorio no podemos abrirte la cuenta. No vendemos tus datos ni mostramos publicidad.</p>

      <h2>Con quién los compartimos</h2>
      <ul>
        <li>Supabase: base de datos e ingreso. Los datos se guardan en São Paulo, Brasil.</li>
        <li>Vercel: alojamiento del sitio, en Estados Unidos y otros países.</li>
        <li>Google (Gmail): envío de los mails de la cuenta y respuesta a tus mails.</li>
      </ul>
      <p>
        También podemos comunicar datos por orden de una autoridad competente. Estados Unidos, entre otros países, no
        tiene un nivel de protección que la autoridad argentina considere adecuado. Por eso te pedimos consentimiento
        expreso para transferirlos.
      </p>

      <h2>Cuánto tiempo los guardamos</h2>
      <p>
        Los de la cuenta, mientras la tengas. Si pedís cerrarla, los borramos dentro de los 30 días, y las copias de
        respaldo dentro de los 90.
      </p>

      <h2>Tus derechos</h2>
      <p>
        Podés pedir acceso a tus datos, corregirlos, borrarlos o retirar tu consentimiento escribiendo a{" "}
        {RESPONSABLE.mail} desde el mail de tu cuenta. El acceso se responde en 10 días corridos y es gratuito a
        intervalos de al menos seis meses; la corrección o el borrado, en 5 días hábiles.
      </p>
      <p>{LEYENDA_AAIP}</p>

      <h2>Cookies y menores</h2>
      <p>
        Usamos solo las cookies necesarias para mantener tu sesión. Sin cuenta, tu despensa puede quedar guardada en tu
        navegador y no nos llega. Olleando está pensado para personas de 16 años o más.
      </p>
    </article>
  );
}
