"use client";

import { Search, X } from "lucide-react";

/** Campo para filtrar una lista mientras se escribe. */
export function SearchField({
  label,
  value,
  onChange,
  autoFocus,
}: {
  /** Qué se busca: es la ayuda dentro del campo y su nombre para lectores de pantalla. */
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoFocus?: boolean;
}) {
  return (
    <div className="focus-ring-within flex min-h-14 items-center gap-2 rounded-md bg-paper pl-3.5 shadow-card ring-1 ring-border-control/60 ring-inset">
      <Search aria-hidden className="h-5 w-5 shrink-0 text-text-2" />
      <input
        type="search"
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={label}
        autoFocus={autoFocus}
        className="min-h-13 w-full min-w-0 bg-transparent text-field text-ink outline-none placeholder:text-text-4 [&::-webkit-search-cancel-button]:hidden"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Borrar búsqueda"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md text-text-2 hover:bg-surface"
        >
          <X aria-hidden className="h-5 w-5" />
        </button>
      ) : null}
    </div>
  );
}
