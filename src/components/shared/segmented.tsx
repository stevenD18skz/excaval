"use client";

import { cn } from "@/lib/utils";

interface SegmentedOption {
  value: string;
  label: string;
  count?: number;
}

interface SegmentedProps {
  options: SegmentedOption[];
  value: string;
  onChange: (value: string) => void;
  /** Nombre del grupo para lectores de pantalla (ej. "Sección de cobros"). */
  label?: string;
  /** Pestañas sobre la franja negra de la pantalla. */
  band?: boolean;
  className?: string;
}

/** Selector de 2 a 4 opciones: la elegida va en amarillo. 48px de alto. */
export function Segmented({ options, value, onChange, label, band = false, className }: SegmentedProps) {
  const group = (
    <div role="group" aria-label={label} className={cn("flex", band ? "border-b border-ink-line" : "rounded-lg bg-paper p-1 ring-1 ring-ink ring-inset", className)}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              "min-h-12 min-w-0 flex-1 px-1.5 font-heading text-section leading-tight font-semibold transition-colors duration-150",
              band
                ? cn("focus-inset -mb-px border-b-4", active ? "border-accent-500 text-accent-500" : "border-transparent text-text-on-dark hover:text-paper active:bg-ink-soft")
                : cn("rounded-md", active ? "bg-ink text-accent-500" : "text-text-2 hover:bg-surface hover:text-ink active:bg-surface-strong")
            )}
          >
            {opt.label}
            {opt.count !== undefined ? <span className="tabular whitespace-nowrap"> {opt.count}</span> : null}
          </button>
        );
      })}
    </div>
  );
  return band ? <div className="band print:hidden">{group}</div> : group;
}
