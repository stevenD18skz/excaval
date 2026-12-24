"use client";

import { cn } from "@/lib/utils";

/** Pocos filtros pasan al renglón de abajo si no caben; con más de cinco, la fila se desliza para no empujar la lista. El número dice cuántos hay antes de tocar. */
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
    <div role="group" aria-label={label} className={cn("flex gap-2 py-1 lg:mx-0 lg:flex-wrap lg:px-0", options.length > 5 ? "-mx-4 overflow-x-auto px-4 [scrollbar-width:none]" : "flex-wrap")}>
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
