import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ProgressBar } from "./progress-bar";

/** Ficha a dos columnas en escritorio y una sola en el celular (D-053). */
export function DetailColumns({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("grid grid-cols-1 gap-5 lg:grid-cols-2 lg:items-start lg:gap-6", className)}>{children}</div>;
}

/** Una de las columnas de la ficha. */
export function DetailColumn({ children }: { children: ReactNode }) {
  return <div className="flex min-w-0 flex-col gap-5">{children}</div>;
}

interface DetailFigureProps {
  label: ReactNode;
  value: ReactNode;
  badge?: ReactNode;
  sub?: ReactNode;
  /** Avance del abono, con su texto. */
  progress?: { pct: number; text: string; tone?: "in" | "out" };
  /** Debajo de la cifra: la línea de tiempo. */
  children?: ReactNode;
  className?: string;
}

/** La cifra principal de una hoja de detalle. */
export function DetailFigure({ label, value, badge, sub, progress, children, className }: DetailFigureProps) {
  return (
    <div className={cn("on-ink rounded-lg bg-ink p-4 text-paper lg:p-5", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-body text-text-2">{label}</span>
        {badge}
      </div>
      <div className="tabular mt-0.5 text-hero leading-none font-bold text-accent-500">{value}</div>
      {sub ? <div className="mt-1 text-meta text-text-2">{sub}</div> : null}
      {progress ? (
        <div className="mt-3">
          <p className="flex items-center justify-between gap-2 text-meta text-paper">
            <span>{progress.text}</span>
            <span className="tabular">{progress.pct}%</span>
          </p>
          <ProgressBar pct={progress.pct} tone={progress.tone} className="mt-1.5 bg-ink-line" />
        </div>
      ) : null}
      {children}
    </div>
  );
}

export interface FactTile {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  tone?: "danger";
  /** Ocupa el renglón completo (un concepto largo). */
  wide?: boolean;
}

/** Datos con su icono, dos por renglón: se ubican por la forma antes de leer. Los vacíos no se muestran. */
export function FactTiles({ items, className }: { items: FactTile[]; className?: string }) {
  const shown = items.filter((i) => i.value);
  if (shown.length === 0) return null;
  return (
    <dl className={cn("grid grid-cols-2 gap-2", className)}>
      {shown.map((i) => (
        <div
          key={i.label}
          className={cn(
            "min-w-0 rounded-lg p-3",
            i.tone === "danger" ? "bg-status-maintenance-bg text-status-maintenance-text" : "bg-surface text-ink",
            i.wide && "col-span-2"
          )}
        >
          <dt className={cn("flex items-center gap-2 text-label [&_svg]:h-5 [&_svg]:w-5 [&_svg]:shrink-0", i.tone === "danger" ? "" : "text-text-2 [&_svg]:text-ink")}>
            {i.icon} {i.label}
          </dt>
          <dd className="mt-0.5 text-body leading-snug font-semibold">{i.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Datos sueltos en filas "nombre: valor", para fichas técnicas. Los vacíos no se muestran. */
export function FactList({ items }: { items: { label: string; value: ReactNode; tone?: "danger" }[] }) {
  return (
    <dl className="divide-y divide-divider">
      {items
        .filter((i) => i.value)
        .map((i) => (
          <div key={i.label} className="flex items-baseline justify-between gap-4 py-3">
            <dt className="shrink-0 text-meta text-text-3">{i.label}</dt>
            <dd className={cn("text-right text-body font-medium text-ink", i.tone === "danger" && "text-status-maintenance-text")}>
              {i.value}
            </dd>
          </div>
        ))}
    </dl>
  );
}
