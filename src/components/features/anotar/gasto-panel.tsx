"use client";

import { Check, Store, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ActionBar, FormBody, FormHeader } from "@/components/features/forms/form-kit";
import { MachineTile } from "@/components/features/machines/machine-tile";
import { CategoryIcon } from "@/components/shared/category-icon";
import { DetailColumn, DetailColumns, DetailFigure, FactTiles } from "@/components/shared/detail";
import { StatusBadge } from "@/components/shared/status-badge";
import { useExcavalData } from "@/lib/excaval/data-context";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { formatLongDate } from "@/lib/excaval/dates";
import { formatMoney } from "@/lib/excaval/money";
import { EXPENSE_CAT_META } from "@/lib/excaval/types";
import { SupportPreview } from "./support-preview";

/** Ficha de un gasto ya hecho: sus datos, el soporte y, para el socio, la revisión. */
export function GastoPanel({ expenseId }: { expenseId: string }) {
  const e = useExcavalData((d) => d.expenses.find((x) => x.id === expenseId));
  const role = useExcavalData((d) => d.me.role);
  const review = useExcavalData((d) => d.reviews.find((r) => r.settlementId === expenseId));
  const actions = useExcavalActions();

  if (!e) {
    return (
      <>
        <FormHeader title="Gasto" />
        <FormBody>
          <p className="text-body text-ink">Ya no encontramos este gasto. Es posible que lo hayan deshecho o anulado.</p>
        </FormBody>
      </>
    );
  }
  const sinSoporte = !e.photo && e.cat !== "SUELDO";

  return (
    <>
      <FormHeader leading={<CategoryIcon kind={e.cat} size="lg" />} title={e.desc} subtitle={EXPENSE_CAT_META[e.cat].label} />
      <FormBody>
        <DetailColumns>
          <DetailColumn>
            <DetailFigure
              label="Se pagó"
              value={formatMoney(e.amount)}
              badge={sinSoporte ? <StatusBadge tone="maintenance">Sin foto</StatusBadge> : e.needsReview ? <StatusBadge tone="available">Por revisar</StatusBadge> : undefined}
              sub={formatLongDate(e.date)}
            />
            <FactTiles
              items={[
                { icon: <Store aria-hidden />, label: "Proveedor", value: e.partyName },
                { icon: <UserRound aria-hidden />, label: "Anotado por", value: e.recordedBy },
              ]}
            />
            {e.machine !== "—" ? <MachineTile code={e.machine} /> : null}
          </DetailColumn>
          {e.cat === "SUELDO" && !e.photo ? null : (
            <DetailColumn>
              <SupportPreview obligationId={e.obligationId} noun="el recibo" />
            </DetailColumn>
          )}
        </DetailColumns>
      </FormBody>
      {role === "owner" && review ? (
        <ActionBar>
          <Button type="button" size="lg" onClick={() => actions.review(review)}>
            <Check aria-hidden /> Marcar revisado
          </Button>
        </ActionBar>
      ) : null}
    </>
  );
}
