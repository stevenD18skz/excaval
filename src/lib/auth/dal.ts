import { cache } from "react";
import { redirect } from "next/navigation";
import { getSession } from "./session";
import type { SessionPayload } from "./token";

/**
 * Verificación real de la sesión, la que protege de verdad. El proxy solo hace
 * un filtro previo; esta es la comprobación que corre junto a los datos.
 *
 * `cache` la memoiza dentro de un mismo render, así varios componentes pueden
 * llamarla sin releer la cookie cada vez.
 */
export const verifySession = cache(async (): Promise<SessionPayload> => {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  return session;
});
