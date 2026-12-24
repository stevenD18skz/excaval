"use client";

import { Button } from "@/components/ui/button";
import { ActionBar, FormBody, FormHeader } from "@/components/features/forms/form-kit";
import { DetailFigure, FactList } from "@/components/shared/detail";
import { StatusBadge } from "@/components/shared/status-badge";
import { useExcavalData } from "@/lib/excaval/data-context";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { formatLongDate } from "@/lib/excaval/dates";
import { formatMoney } from "@/lib/excaval/money";
import { EXPENSE_CAT_META } from "@/lib/excaval/types";
import { UploadSupportButton, ViewSupportButton } from "./support-buttons";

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
      <FormHeader title={e.desc} subtitle={EXPENSE_CAT_META[e.cat].label} />
      <FormBody>
        <DetailFigure
          label="Se pagó"
          value={formatMoney(e.amount)}
          badge={sinSoporte ? <StatusBadge tone="maintenance">Sin foto</StatusBadge> : e.needsReview ? <StatusBadge tone="available">Por revisar</StatusBadge> : undefined}
        />
        <FactList
          items={[
            { label: "Fecha", value: formatLongDate(e.date) },
            { label: "Proveedor", value: e.partyName },
            { label: "Máquina", value: e.machine !== "—" ? e.machine : null },
            { label: "Anotado por", value: e.recordedBy },
          ]}
        />
        {e.photo ? (
          <div className="flex flex-wrap gap-2">
            <ViewSupportButton obligationId={e.obligationId} />
          </div>
        ) : null}
      </FormBody>
      {actions.canWrite && (sinSoporte || (role === "owner" && review)) ? (
        <ActionBar>
          {role === "owner" && review ? (
            <Button type="button" size="lg" onClick={() => actions.review(review)}>
              Marcar revisado
            </Button>
          ) : null}
          {sinSoporte ? <UploadSupportButton obligationId={e.obligationId} label="Subir foto del recibo" /> : null}
        </ActionBar>
      ) : null}
    </>
  );
}
