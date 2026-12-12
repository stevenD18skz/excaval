import { Info } from "lucide-react";

/**
 * Aviso permanente mientras los datos vivan en sessionStorage (ROADMAP Fase 0).
 * Se retira cuando el panel lea y escriba en Supabase (Fase 2).
 */
export function DemoBanner() {
  return (
    <div
      role="status"
      className="flex items-start gap-2 border-b border-accent-700 bg-accent-100 px-4 py-2.5 text-[14px] leading-snug text-accent-ink"
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} aria-hidden />
      <p>
        <strong className="font-semibold">Modo demostración:</strong> los datos son de ejemplo
        y lo que anotes se borra al cerrar esta pestaña.
      </p>
    </div>
  );
}
