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
  size?: "mobile" | "desktop";
  /** "paper": activo negro/blanco (Cuentas). "accent": activo negro/amarillo (Salidas). */
  tone?: "paper" | "accent";
  /** Nombre del grupo para lectores de pantalla (ej. "Filtrar facturas"). */
  label?: string;
  className?: string;
}

/** Filtro segmentado: activo negro, inactivo blanco. 15px, sentence case, 48px de alto. */
export function Segmented({
  options,
  value,
  onChange,
  size = "mobile",
  tone = "paper",
  label,
  className,
}: SegmentedProps) {
  return (
    <div role="group" aria-label={label} className={cn("flex border border-ink", className)}>
      {options.map((opt, i) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              "min-h-12 min-w-0 flex-1 px-2 text-meta leading-tight font-semibold text-balance",
              size === "desktop" && "px-4",
              i > 0 && "border-l border-ink",
              active
                ? tone === "accent"
                  ? "bg-ink text-accent-500"
                  : "bg-ink text-paper"
                : "bg-paper text-text-2 hover:bg-surface"
            )}
          >
            {opt.label}
            {opt.count !== undefined ? ` ${opt.count}` : ""}
          </button>
        );
      })}
    </div>
  );
}
