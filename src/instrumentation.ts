/**
 * Se ejecuta una vez al arrancar cada instancia del servidor (no durante
 * `next build`). Falla de entrada si falta la clave de sesión en producción:
 * mejor un despliegue que no arranca que uno donde cualquiera puede firmar una
 * sesión con la clave de respaldo que está en el código (ROADMAP Fase 0).
 */
export function register() {
  const isBuild = process.env.NEXT_PHASE === "phase-production-build";
  if (process.env.NODE_ENV === "production" && !isBuild && !process.env.AUTH_SECRET) {
    throw new Error(
      "Falta la variable de entorno AUTH_SECRET. Defínela en Vercel (Settings → Environment Variables) antes de desplegar."
    );
  }
}
