import { createClient } from "@supabase/supabase-js";
import { supabaseUrl } from "@/lib/config";

/**
 * Cliente con la clave service_role: se salta RLS. Solo para código de servidor (acciones),
 * y solo para llamar funciones que validan todo por su cuenta. No importar desde componentes de cliente.
 */
export function supabaseServicio() {
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!clave) throw new Error("Falta SUPABASE_SERVICE_ROLE_KEY");
  return createClient(supabaseUrl, clave, { auth: { persistSession: false, autoRefreshToken: false } });
}
