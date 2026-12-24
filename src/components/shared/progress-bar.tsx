import { cn } from "@/lib/utils";

/** Avance de un abono o de la nómina. Siempre va junto al texto que dice lo mismo. */
export function ProgressBar({ pct, tone = "in", className }: { pct: number; tone?: "in" | "out" | "loss"; className?: string }) {
  return (
    <span aria-hidden className={cn("block h-2 overflow-hidden rounded-full bg-surface-strong", className)}>
      <span
        className={cn("block h-full rounded-full", tone === "in" ? "bg-status-working" : tone === "loss" ? "bg-status-maintenance" : "bg-ink")}
        style={{ width: `${Math.max(0, Math.min(100, pct))}%` }}
      />
    </span>
  );
}
