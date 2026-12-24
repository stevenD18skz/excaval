"use client";

import { X } from "lucide-react";

/** Aviso de que la lista está filtrada (por un enlace o el buscador), con cómo quitarlo. */
export function FilterChip({ label, onClear }: { label: string; onClear: () => void }) {
  return (
    <button
      type="button"
      onClick={onClear}
      className="flex min-h-12 w-fit items-center gap-2 rounded-md bg-ink pr-3 pl-4 text-meta font-semibold text-accent-500 transition-colors duration-150 hover:bg-ink-line"
    >
      <span className="sr-only">Quitar filtro: </span>
      {label}
      <X aria-hidden className="h-5 w-5" />
    </button>
  );
}
