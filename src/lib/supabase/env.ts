/**
 * Variables de Supabase. Son públicas a propósito (van al navegador): la URL del
 * proyecto y la clave *publishable*, que no da permisos por sí sola: todo lo
 * protege RLS. La clave secreta (service role) nunca se usa en esta app.
 */
export function supabaseEnv(): { url: string; key: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Faltan NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. " +
        "Defínelas en .env.local (desarrollo) o en Vercel (producción)."
    );
  }
  return { url, key };
}
