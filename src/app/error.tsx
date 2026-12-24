"use client"; // Los límites de error tienen que ser componentes de cliente.

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

/**
 * Si no se pudieron leer los datos (sin señal, Supabase caído), se explica en
 * palabras y se ofrece reintentar (agy, Fase 3 §10). Nunca una pantalla en blanco.
 */
export default function Error({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error("[excaval] error de pantalla:", error);
  }, [error]);

  return (
    <main className="flex min-h-full flex-1 items-center justify-center bg-surface p-4">
      <div role="alert" className="flex w-full max-w-md flex-col gap-3 rounded-lg bg-paper p-6 text-ink shadow-card">
        <h1 className="text-title font-bold tracking-[-.02em]">No se pudieron cargar los datos</h1>
        <p className="text-body text-text-2">Revisa tu conexión a internet e intenta de nuevo.</p>
        <Button type="button" size="lg" onClick={() => unstable_retry()} className="mt-2">
          Intentar de nuevo
        </Button>
      </div>
    </main>
  );
}
