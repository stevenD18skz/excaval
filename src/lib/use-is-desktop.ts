"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(min-width: 1024px)"; // = breakpoint `lg` de Tailwind

function subscribe(onChange: () => void) {
  const mql = window.matchMedia(QUERY);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}

/**
 * true en escritorio (≥ 1024px). Sirve para montar UNA sola ventana: la hoja
 * inferior en el celular o el diálogo en escritorio. Montar las dos y ocultar
 * una con CSS deja dos modales vivos peleando por el foco (TalkBack se pierde).
 * En el servidor y durante la hidratación devuelve null ("todavía no se sabe"):
 * así no se abre la hoja para luego cambiarla por el diálogo al cargar un enlace
 * directo (?factura=…) en escritorio.
 */
export function useIsDesktop(): boolean | null {
  return useSyncExternalStore<boolean | null>(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => null
  );
}
