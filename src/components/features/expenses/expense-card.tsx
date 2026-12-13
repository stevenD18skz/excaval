"use client";

import { Camera, ClipboardCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Expense } from "@/lib/excaval/types";
import { EXPENSE_CAT_META } from "@/lib/excaval/types";
import { CategoryIcon } from "@/components/shared/category-icon";
import { Money } from "@/components/shared/money";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { formatShortDate } from "@/lib/excaval/dates";
import { useExcavalData } from "@/lib/excaval/data-context";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { UploadSupportButton, ViewSupportButton } from "@/components/features/anotar/support-buttons";

interface ExpenseCardProps {
  expense: Expense;
  size?: "sm" | "lg";
  className?: string;
}

/**
 * Un gasto (plata que salió): categoría, qué fue, cuándo, quién lo anotó y monto.
 * "Sin soporte" con "Subir foto" (D-010); "Por revisar" para el socio (D-014).
 */
export function ExpenseCard({ expense, className }: ExpenseCardProps) {
  const meta = EXPENSE_CAT_META[expense.cat];
  const role = useExcavalData((d) => d.me.role);
  const review = useExcavalData((d) => d.reviews.find((r) => r.settlementId === expense.id));
  const actions = useExcavalActions();
  const sinSoporte = !expense.photo && expense.cat !== "SUELDO";

  return (
    <div className={cn("flex flex-col gap-2 border border-divider p-3", className)}>
      <div className="flex items-center gap-3">
        <CategoryIcon kind={expense.cat} />
        <span className="min-w-0 flex-1">
          <span className="block text-body font-semibold text-ink">{expense.desc}</span>
          <span className="mt-0.5 block text-meta text-text-2">
            {meta.label} · {formatShortDate(expense.date)}
            {expense.machine !== "—" ? ` · ${expense.machine}` : ""}
            {expense.recordedBy ? ` · ${expense.recordedBy}` : ""}
          </span>
        </span>
        <span className="tabular shrink-0 text-section font-semibold text-ink">
          <Money value={expense.amount} sign="negative" />
        </span>
      </div>

      {sinSoporte || expense.needsReview || expense.photo ? (
        <div className="flex flex-wrap items-center gap-2">
          {sinSoporte ? <StatusBadge tone="maintenance">Sin soporte</StatusBadge> : null}
          {expense.photo ? (
            <span className="flex items-center gap-1 text-meta text-text-2">
              <Camera aria-hidden className="h-4 w-4" strokeWidth={1.8} /> Con soporte
            </span>
          ) : null}
          {expense.needsReview ? (
            <StatusBadge tone="available" icon={ClipboardCheck}>
              Por revisar
            </StatusBadge>
          ) : null}
          <span className="flex flex-1 flex-wrap justify-end gap-2">
            {sinSoporte ? <UploadSupportButton obligationId={expense.obligationId} /> : null}
            {expense.photo ? <ViewSupportButton obligationId={expense.obligationId} /> : null}
            {role === "owner" && review ? (
              <Button type="button" onClick={() => actions.review(review)}>
                Marcar revisado
              </Button>
            ) : null}
          </span>
        </div>
      ) : null}
    </div>
  );
}
