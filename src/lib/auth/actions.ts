"use server";

import { redirect } from "next/navigation";
import { createSession, deleteSession } from "./session";
import { signInWithGoogle, signInWithPassword } from "./provider";

export interface LoginState {
  error?: string;
  /** Se conserva para no obligar a reescribir el correo tras un fallo. */
  email?: string;
}

/** Acción del formulario de acceso. Se usa con `useActionState`. */
export async function login(
  _prevState: LoginState,
  formData: FormData,
): Promise<LoginState> {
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

  await createSession(result.user);

  // Solo rutas internas: evita que un `?next=` manipulado lleve a otro dominio.
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
}

/** Acceso con Google. Queda listo para cuando Supabase tenga el proveedor activo. */
export async function loginWithGoogle(
  prevState: LoginState,
): Promise<LoginState> {
  const result = await signInWithGoogle();

  if (!result.ok) {
    // Se conserva el correo ya escrito para no vaciarle el formulario.
    return { ...prevState, error: result.error };
  }

  redirect(result.redirectUrl);
}

/** Cierra la sesión y devuelve a la landing pública. */
export async function logout(): Promise<void> {
  await deleteSession();
  redirect("/");
}
