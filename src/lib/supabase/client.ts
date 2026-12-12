import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./database.types";

/** Cliente del navegador: solo para subir fotos al Storage con la sesión del usuario. */
export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
  );
}
