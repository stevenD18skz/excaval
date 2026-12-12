import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "./database.types";
import { supabaseEnv } from "./env";

/**
 * Cliente de servidor con la sesión del usuario (cookies). Todo lo que lee o
 * escribe pasa por RLS con el rol de quien está conectado. Se crea uno nuevo en
 * cada petición: nunca se guarda en una variable global.
 */
export async function createClient() {
  const cookieStore = await cookies();
  const { url, key } = supabaseEnv();

  return createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Desde un Server Component no se pueden escribir cookies; el proxy
          // ya refrescó la sesión en esta misma petición.
        }
      },
    },
  });
}
