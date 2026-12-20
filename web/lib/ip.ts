import { createHmac } from "node:crypto";
import { headers } from "next/headers";

/** Primeros 64 bits de una IPv6 (lo que se reparte a un hogar), en forma fija: "2001:0db8:0000:0000". */
export function prefijo64(ip: string): string {
  const [a, b = ""] = ip.split("::");
  const izq = a ? a.split(":") : [];
  const der = b ? b.split(":") : [];
  const relleno = ip.includes("::") ? Array(Math.max(0, 8 - izq.length - der.length)).fill("0") : [];
  return [...izq, ...relleno, ...der].slice(0, 4).map((x) => x.padStart(4, "0")).join(":");
}

/**
 * Huella irreversible de la IP de quien navega, para el límite por IP. Devuelve null, y el límite no se
 * aplica, si falta IP_HASH_SECRET o no hay IP. En Vercel, x-forwarded-for trae la IP real del cliente.
 */
export async function huellaIp(): Promise<string | null> {
  const secreto = process.env.IP_HASH_SECRET;
  const h = await headers();
  const ip = (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "").trim().replace(/^::ffff:/i, "");
  if (!secreto || !ip) return null;
  return createHmac("sha256", secreto).update(ip.includes(":") ? prefijo64(ip) : ip).digest("hex");
}
