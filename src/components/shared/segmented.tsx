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
  className?: string;
}

/** Selector de 2 a 4 opciones: la elegida se levanta en blanco sobre el carril gris. 48px de alto. */
export function Segmented({ options, value, onChange, label, className }: SegmentedProps) {
  return (
    <div role="group" aria-label={label} className={cn("flex rounded-lg bg-surface-strong p-[3px]", className)}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              "min-h-12 min-w-0 flex-1 rounded-[13px] px-2 text-meta leading-tight transition-colors duration-150",
              active ? "bg-paper font-semibold text-ink shadow-card" : "font-medium text-text-2 hover:text-ink active:bg-paper/60"
            )}
          >
            {opt.label}
            {opt.count !== undefined ? <span className="tabular whitespace-nowrap"> {opt.count}</span> : null}
          </button>
        );
      })}
    </div>
  );
}
