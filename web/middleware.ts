import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { VERSION_PRIVACIDAD } from "@/lib/legal";

/** Lo que se puede ver sin haber aceptado la política. */
const SIN_CONSENTIMIENTO = ["/consentimiento", "/privacidad", "/ingresar", "/clave", "/auth"];

/** Renueva la sesión de Supabase en cada pedido. En modo demo no hace nada. */
export async function middleware(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const clave = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  let respuesta = NextResponse.next({ request });
  if (!url || !clave) return respuesta;

  const sb = createServerClient(url, clave, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (lista) => {
        for (const { name, value } of lista) request.cookies.set(name, value);
        respuesta = NextResponse.next({ request });
        for (const { name, value, options } of lista) respuesta.cookies.set(name, value, options);
      },
    },
  });
  const {
    data: { user },
  } = await sb.auth.getUser();
  const ruta = request.nextUrl.pathname;
  if (!user || request.method !== "GET" || SIN_CONSENTIMIENTO.some((r) => ruta === r || ruta.startsWith(`${r}/`))) {
    return respuesta;
  }
  const { data, error } = await sb
    .from("consentimientos")
    .select("version")
    .eq("usuario_id", user.id)
    .eq("version", VERSION_PRIVACIDAD)
    .maybeSingle();
  // Si la consulta falla no se bloquea el sitio.
  if (error || data) return respuesta;
  const destino = NextResponse.redirect(new URL("/consentimiento", request.url));
  for (const cookie of respuesta.cookies.getAll()) destino.cookies.set(cookie);
  return destino;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg).*)"],
};
