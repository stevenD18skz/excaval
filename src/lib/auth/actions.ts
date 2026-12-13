"use server";

import { redirect } from "next/navigation";
import { signInWithPassword, signOut } from "./provider";

/**
 * Solo rutas internas: evita que un `?next=` manipulado lleve a otro dominio.
 * `//sitio` y `/\sitio` los navegadores los leen como otro dominio.
 */
function safeNext(next: string): string {
  return /^\/(?![\/\\])/.test(next) ? next : "/dashboard";
}

export interface LoginState {
  error?: string;
  /** Se conserva para no obligar a reescribir el correo tras un fallo. */
  email?: string;
}

/** Acción del formulario de acceso. Se usa con `useActionState`. */
export async function login(_prevState: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "/dashboard");

  if (!email || !password) {
    return { error: "Escribe tu correo y tu contraseña.", email };
  }

  const result = await signInWithPassword(email, password);
  if (!result.ok) {
    return { error: result.error, email };
  }

  redirect(safeNext(next));
}

/** Acceso con Google: aún no disponible (ver GOOGLE_HABILITADO). */
export async function loginWithGoogle(prevState: LoginState): Promise<LoginState> {
  return { ...prevState, error: "El acceso con Google todavía no está disponible. Entra con tu correo." };
}

/** Cierra la sesión y devuelve a la portada. */
export async function logout(): Promise<void> {
  await signOut();
  redirect("/");
}
