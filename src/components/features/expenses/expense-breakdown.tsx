import { cn } from "@/lib/utils";
import type { BreakdownItem } from "@/lib/excaval/aggregates";
import { formatMoney } from "@/lib/excaval/money";

interface ExpenseBreakdownProps {
  items: BreakdownItem[];
  className?: string;
}

/** "A dónde se fue la plata": barra por categoría, de la que más se llevó a la que menos. */
export function ExpenseBreakdown({
  items,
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
            className="mt-1 h-[9px] overflow-hidden rounded-full bg-surface"
          >
            <div
              className="h-full rounded-full bg-ink"
              style={{ width: `${item.barPct}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
