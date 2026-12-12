import { Camera } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Expense } from "@/lib/excaval/types";
import { EXPENSE_CAT_META } from "@/lib/excaval/types";
import { CategoryIcon } from "@/components/shared/category-icon";
import { Money } from "@/components/shared/money";
import { formatShortDate } from "@/lib/excaval/dates";

interface ExpenseCardProps {
  expense: Expense;
  size?: "sm" | "lg";
  className?: string;
}

/** Fila de gasto: icono de la categoría + descripción + fecha/categoría/máquina + monto. */
export function ExpenseCard({ expense, className }: ExpenseCardProps) {
  const meta = EXPENSE_CAT_META[expense.cat];

  return (
    <div className={cn("flex items-center gap-3 border border-divider p-3", className)}>
      <CategoryIcon kind={expense.cat} />
      <span className="min-w-0 flex-1">
        <span className="block text-body font-semibold text-ink">{expense.desc}</span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-meta text-text-3">
          <span>
            {meta.label} · {formatShortDate(expense.date)}
            {expense.machine !== "—" ? ` · ${expense.machine}` : ""}
          </span>
          {expense.photo ? (
            <span className="flex items-center gap-1 text-text-2">
              <Camera aria-hidden className="h-4 w-4" strokeWidth={1.8} />
              con recibo
            </span>
          ) : null}
        </span>
      </span>
      <span className="tabular shrink-0 text-section font-semibold text-ink">
        <Money value={expense.amount} sign="negative" />
      </span>
    </div>
  );
}
