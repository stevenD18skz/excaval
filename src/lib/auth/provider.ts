import "server-only";
import { createClient } from "@/lib/supabase/server";

/**
 * Proveedor de autenticación: Supabase Auth con correo y contraseña (D-002).
 * Los usuarios los crea un socio desde Supabase (Authentication → Users) y les
 * da rol con `private.add_member(...)`; no hay registro abierto en la app.
 */

export type SignInResult = { ok: true } | { ok: false; error: string };

export async function signInWithPassword(email: string, password: string): Promise<SignInResult> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });

  if (!error) return { ok: true };
  if (error.code === "invalid_credentials") {
    return { ok: false, error: "Correo o contraseña incorrectos." };
  }
  if (error.code === "email_not_confirmed") {
    return { ok: false, error: "Ese correo todavía no está confirmado. Pídele a un socio que lo revise." };
  }
  if (error.status === 429) {
    return { ok: false, error: "Demasiados intentos. Espera un minuto y vuelve a intentar." };
  }
  return { ok: false, error: "No pudimos conectar. Revisa la señal y vuelve a intentar." };
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  // Solo este celular: la sesión de los demás equipos sigue abierta.
  await supabase.auth.signOut({ scope: "local" });
}
