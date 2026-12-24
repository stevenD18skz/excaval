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

/** Selector de 2 a 4 opciones: la elegida en negro, las demás sobre gris. 48px de alto. */
export function Segmented({ options, value, onChange, label, className }: SegmentedProps) {
  return (
    <div role="group" aria-label={label} className={cn("flex gap-1 rounded-lg bg-surface-strong p-1", className)}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              "min-h-12 min-w-0 flex-1 rounded-md px-2 text-meta leading-tight font-semibold transition-colors duration-150",
              active ? "bg-ink text-paper" : "text-text-2 hover:bg-surface active:bg-surface"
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
