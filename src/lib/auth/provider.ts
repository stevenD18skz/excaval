import type { SessionPayload } from "./token";

/**
 * Proveedor de autenticación.
 *
 * Es el único archivo que sabe *cómo* se validan las credenciales. Hoy compara
 * contra un usuario fijo; mañana llamará a Supabase Auth. El resto de la app
 * (acciones, DAL, proxy, login) solo consume estas tres funciones, así que la
 * migración se limita a este módulo.
 *
 * ── Para migrar a Supabase ────────────────────────────────────────────────
 * 1. Definir en `.env.local`:
 *      NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY
 * 2. `signInWithPassword`: reemplazar el bloque hardcodeado por
 *      const supabase = await createClient();            // @/lib/supabase/server
 *      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
 *      if (error) return { ok: false, error: "Correo o contraseña incorrectos." };
 *      return { ok: true, user: { userId: data.user.id, email: data.user.email!, name: ... } };
 * 3. `signInWithGoogle`: habilitar el proveedor Google en el panel de Supabase y
 *      const { data, error } = await supabase.auth.signInWithOAuth({
 *        provider: "google",
 *        options: { redirectTo: `${origin}/auth/callback` },
 *      });
 *      return { ok: true, redirectUrl: data.url };
 *    Además crear la ruta `src/app/auth/callback/route.ts` que llame a
 *    `supabase.auth.exchangeCodeForSession(code)` y redirija a `/dashboard`.
 * 4. Una vez Supabase maneje la cookie de sesión, `token.ts` y `session.ts`
 *    dejan de hacer falta: `getSession()` pasa a envolver `supabase.auth.getUser()`.
 */

/** Usuario autenticado, sin el campo de expiración que agrega la sesión. */
export type AuthUser = Omit<SessionPayload, "expiresAt">;

export type SignInResult =
  | { ok: true; user: AuthUser }
  | { ok: false; error: string };

export type OAuthResult =
  | { ok: true; redirectUrl: string }
  | { ok: false; error: string };

/**
 * Credenciales provisionales de la gerencia.
 * TEMPORAL: se elimina cuando entre Supabase Auth.
 */
const CUENTA_DEMO = {
  email: "admin@excaval.co",
  password: "excaval2026",
  name: "Gerencia Excaval",
  userId: "admin-local",
} as const;

/** Valida correo y contraseña. Hoy: comparación fija. Mañana: Supabase. */
export async function signInWithPassword(
  email: string,
  password: string,
): Promise<SignInResult> {
  // TEMPORAL — bloque hardcodeado, ver instrucciones de migración arriba.
  const emailNormalizado = email.trim().toLowerCase();

  if (
    emailNormalizado === CUENTA_DEMO.email &&
    password === CUENTA_DEMO.password
  ) {
    return {
      ok: true,
      user: {
        userId: CUENTA_DEMO.userId,
        email: CUENTA_DEMO.email,
        name: CUENTA_DEMO.name,
      },
    };
  }

  return { ok: false, error: "Correo o contraseña incorrectos." };
}

/** Inicio de sesión con Google. Aún no disponible: requiere Supabase. */
export async function signInWithGoogle(): Promise<OAuthResult> {
  return {
    ok: false,
    error: "El acceso con Google se habilita al conectar Supabase.",
  };
}

/** Indica si el botón de Google debe mostrarse activo en el formulario. */
export const GOOGLE_HABILITADO = false;
