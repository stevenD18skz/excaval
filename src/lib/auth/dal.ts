import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import type { Enums } from "@/lib/supabase/database.types";

export type AppRole = Enums<"app_role">;

export interface Member {
  userId: string;
  email: string;
  orgId: string;
  role: AppRole;
  name: string;
}

/**
 * Usuario conectado y su rol en la empresa, o null. `getClaims` valida la firma
 * del token; la membresía se lee con RLS (solo ve la suya).
 * `cache` la memoiza dentro de un mismo render.
 * Si no hubo conexión, lanza un error (pantalla "Intentar de nuevo"): no es lo
 * mismo que no tener sesión o no tener acceso.
 */
export const getMember = cache(async (): Promise<Member | null | "sin-empresa"> => {
  const supabase = await createClient();
  const { data, error: authError } = await supabase.auth.getClaims();
  if (isAuthRetryableFetchError(authError)) throw authError;
  const claims = data?.claims;
  if (!claims?.sub) return null;

  const leer = () =>
    supabase
      .from("memberships")
      .select("org_id, role, display_name")
      .eq("user_id", claims.sub)
      .eq("active", true)
      .order("created_at")
      .limit(1)
      // Sin una señal propia, Next devuelve la respuesta del primer intento y no vuelve a preguntar.
      .abortSignal(new AbortController().signal)
      .maybeSingle();
  let { data: membership, error } = await leer();
  if (error) {
    // Recién iniciada la sesión, la base puede rechazarla por una fracción de segundo
    // ("JWT issued at future": sus relojes no van iguales). Un momento después ya entra.
    await new Promise((r) => setTimeout(r, 1000));
    ({ data: membership, error } = await leer());
  }
  if (error) throw new Error(`No se pudo leer el acceso: ${error.message}`);
  if (!membership) return "sin-empresa";
  return {
    userId: claims.sub,
    email: typeof claims.email === "string" ? claims.email : "",
    orgId: membership.org_id,
    role: membership.role,
    name: membership.display_name,
  };
});

/**
 * Verificación de la sesión para las páginas del panel: sin sesión va a /login;
 * con sesión pero sin empresa asignada, a /login con el aviso correspondiente.
 */
export async function verifySession(): Promise<Member> {
  const member = await getMember();
  if (member === null) redirect("/login");
  if (member === "sin-empresa") redirect("/login?aviso=sin-acceso");
  return member;
}
