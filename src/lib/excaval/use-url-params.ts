"use client";

import { useSearchParams } from "next/navigation";

/**
 * Filtros y detalles en la dirección (`?tab=`, `?factura=`). Abrir algo agrega
 * una entrada al historial; cerrarlo o filtrar la reemplaza, para que "Atrás"
 * no vuelva a abrir lo que se acaba de cerrar. No pasa por el servidor: es inmediato (D-056).
 */
export function useUrlParams(base: string) {
  const params = useSearchParams();

  function href(changes: Record<string, string | null>): string {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    return next.size ? `${base}?${next}` : base;
  }

  return {
    params,
    href,
    set: (changes: Record<string, string | null>) => window.history.replaceState(null, "", href(changes)),
  };
}
