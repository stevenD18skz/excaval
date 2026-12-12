import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: ReactNode;
  value: ReactNode;
  sub?: ReactNode;
  icon?: ReactNode;
  /** Color del label + icono (ej. text-status-working-text para lo que entró). */
  labelClassName?: string;
  className?: string;
}

/** Tarjeta de cifra: etiqueta con icono, cifra grande tabular y una línea de detalle. */
export function StatCard({
  label,
  value,
  sub,
  icon,
  labelClassName,
  className,
}: StatCardProps) {
  return (
    <div className={cn("border border-divider bg-paper p-4", className)}>
      <div
        className={cn(
          "flex items-center gap-1.5 text-label font-semibold text-text-2",
          labelClassName
        )}
      >
        {icon}
        <span>{label}</span>
      </div>
      <div className="tabular mt-1.5 font-heading text-figure font-bold text-ink">{value}</div>
      {sub ? <div className="mt-1 text-meta text-text-3">{sub}</div> : null}
    </div>
  );
}
