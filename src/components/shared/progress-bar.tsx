import { cn } from "@/lib/utils";

/** Avance de un abono o de la nómina. Siempre va junto al texto que dice lo mismo. */
export function ProgressBar({ pct, tone = "in", className }: { pct: number; tone?: "in" | "out" | "loss"; className?: string }) {
  return (
    <span aria-hidden className={cn("block h-2.5 overflow-hidden bg-surface-strong", className)}>
      <span
        className={cn("block h-full", tone === "in" ? "bg-chart-in ring-[1.5px] ring-ink ring-inset" : tone === "loss" ? "bg-chart-loss" : "bg-chart-out")}
        style={{ width: `${Math.max(0, Math.min(100, pct))}%` }}
      />
    </span>
  );
}
