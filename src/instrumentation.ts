/**
 * Se ejecuta una vez al arrancar cada instancia del servidor (no durante
 * `next build`). Falla de entrada si faltan las variables de Supabase: mejor un
 * despliegue que no arranca que uno que no puede iniciar sesión.
 */
export function register() {
  const isBuild = process.env.NEXT_PHASE === "phase-production-build";
  if (isBuild) return;
  const missing = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"].filter(
    (name) => !process.env[name]
  );
  if (missing.length > 0) {
    throw new Error(
      `Faltan variables de entorno: ${missing.join(", ")}. Defínelas en .env.local o en Vercel (Settings → Environment Variables).`
    );
  }
}
