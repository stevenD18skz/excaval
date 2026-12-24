import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ProgressBar } from "./progress-bar";

interface DetailFigureProps {
  label: ReactNode;
  value: ReactNode;
  badge?: ReactNode;
  sub?: ReactNode;
  /** Avance del abono, con su texto. */
  progress?: { pct: number; text: string; tone?: "in" | "out" };
  className?: string;
}

/** La cifra principal de una hoja de detalle. */
export function DetailFigure({ label, value, badge, sub, progress, className }: DetailFigureProps) {
  return (
    <div className={cn("on-ink rounded-lg bg-ink p-4 text-paper", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-body text-text-2">{label}</span>
        {badge}
      </div>
      <div className="tabular mt-0.5 text-hero leading-none font-bold text-accent-500">{value}</div>
      {sub ? <div className="text-meta text-text-2">{sub}</div> : null}
      {progress ? (
        <div className="mt-3">
          <p className="flex items-center justify-between gap-2 text-meta text-paper">
            <span>{progress.text}</span>
            <span className="tabular">{progress.pct}%</span>
          </p>
          <ProgressBar pct={progress.pct} tone={progress.tone} className="mt-1.5 bg-ink-line" />
        </div>
      ) : null}
    </div>
  );
}

/** Datos sueltos en filas "nombre: valor". Los vacíos no se muestran. */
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
