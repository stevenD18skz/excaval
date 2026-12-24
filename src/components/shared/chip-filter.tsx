"use client";

import { cn } from "@/lib/utils";

/** Fila de filtros que se desliza con el dedo. El número dice cuántos hay antes de tocar. */
export function ChipFilter({
  label,
  options,
  value,
  onChange,
  band = false,
}: {
  label: string;
  options: { value: string; label: string; count?: number }[];
  value: string;
  onChange: (value: string) => void;
  /** Sobre la franja negra de la pantalla. */
  band?: boolean;
}) {
  const row = (
    <div role="group" aria-label={label} className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "flex min-h-12 shrink-0 items-center gap-2 rounded-md px-4 text-meta font-semibold transition-colors duration-150",
              band
                ? active
                  ? "bg-accent-500 text-ink"
                  : "text-paper ring-1 ring-ink-dim ring-inset hover:bg-ink-soft active:bg-ink-line"
                : active
                  ? "bg-ink text-accent-500"
                  : "bg-paper text-ink shadow-card hover:bg-surface active:bg-surface-strong"
            )}
          >
            {o.label}
            {o.count !== undefined ? <span className={cn("tabular font-medium", band ? (active ? "text-ink" : "text-text-on-dark") : active ? "text-text-on-dark" : "text-text-3")}>{o.count}</span> : null}
          </button>
        );
      })}
    </div>
  );
  return band ? <div className="band print:hidden">{row}</div> : row;
}
