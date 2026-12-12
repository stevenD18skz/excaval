import { cn } from "@/lib/utils";
import type { BreakdownItem } from "@/lib/excaval/aggregates";
import { formatMoney } from "@/lib/excaval/money";

interface ExpenseBreakdownProps {
  items: BreakdownItem[];
  barHeight?: number;
  className?: string;
}

/** "A dónde se fue la plata": barra por categoría de egreso, orden fijo. */
export function ExpenseBreakdown({
  items,
  barHeight = 9,
  className,
}: ExpenseBreakdownProps) {
  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {items.map((item) => (
        <div key={item.cat}>
          <div className="flex items-center justify-between gap-2 text-meta">
            <span className="font-semibold text-ink">{item.label}</span>
            <span className="tabular text-text-2">
              {formatMoney(item.amount)} · {item.pct}%
            </span>
          </div>
          <div
            className="mt-1 border border-border-control"
            style={{ height: barHeight }}
          >
            <div
              className="h-full"
              style={{ width: `${item.barPct}%`, backgroundColor: item.fill }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
