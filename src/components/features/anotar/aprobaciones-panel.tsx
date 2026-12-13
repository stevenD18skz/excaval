"use client";

import { ClipboardCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormHeader } from "@/components/features/forms/form-kit";
import { CategoryIcon } from "@/components/shared/category-icon";
import { useExcavalData } from "@/lib/excaval/data-context";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { formatMoney } from "@/lib/excaval/money";
import { dueLabel, formatShortDate, today } from "@/lib/excaval/dates";
import { EXPENSE_CAT_META, FREQUENCY_LABEL } from "@/lib/excaval/types";
import { usePanel } from "./panel-context";
import { ViewSupportButton } from "./support-buttons";

/**
 * Bandeja del socio (D-014): "Por aprobar" = la plata no ha salido, el pago
 * espera visto bueno. "Por revisar" = la secretaria ya pagó; solo se revisa.
 */
export function AprobacionesPanel() {
  const porAprobar = useExcavalData((d) => d.payables.filter((p) => p.awaitingApproval));
  const porRevisar = useExcavalData((d) => d.reviews);
  const actions = useExcavalActions();
  const { open } = usePanel();
  const hoy = today();

  return (
    <>
      <FormHeader title="Aprobaciones" subtitle="Lo que anotaron la secretaria o los operarios y espera a un socio." />
      <div className="flex flex-col gap-6 p-4">
        {porAprobar.length === 0 && porRevisar.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-8 text-center">
            <ClipboardCheck aria-hidden className="h-8 w-8 text-text-2" />
            <p className="text-section font-semibold text-ink">Nada por aprobar ni revisar</p>
            <p className="text-body text-text-2">Estás al día con los pagos anotados por la secretaria.</p>
          </div>
        ) : null}

        {porAprobar.length > 0 ? (
          <section aria-label="Pagos previstos por aprobar">
            <h3 className="text-meta font-semibold text-text-2">Pagos previstos por aprobar · {porAprobar.length}</h3>
            <p className="text-meta text-text-2">La plata todavía no ha salido.</p>
            <ul className="mt-2 flex flex-col gap-3">
              {porAprobar.map((p) => (
                <li key={p.id} className="flex flex-col gap-2 border border-border-control p-3">
                  <div className="flex items-start gap-3">
                    <CategoryIcon kind={p.cat} />
                    <div className="min-w-0 flex-1">
                      <p className="text-body font-semibold text-ink">{p.partyName || p.concept}</p>
                      <p className="text-meta text-text-2">
                        {p.concept} · {EXPENSE_CAT_META[p.cat].label}
                        {p.machineCode !== "—" ? ` · ${p.machineCode}` : ""}
                        {p.frequency ? ` · ${FREQUENCY_LABEL[p.frequency]}` : ""}
                      </p>
                      <p className="text-meta text-text-2">
                        Anotado por {p.createdBy} · {dueLabel(p.dueOn, hoy)}
                      </p>
                    </div>
                    <p className="tabular font-heading text-figure font-bold text-ink">{formatMoney(p.amount)}</p>
                  </div>
                  <ViewSupportButton obligationId={p.id} />
                  <div className="flex flex-col-reverse gap-2 sm:grid sm:grid-cols-2">
                    <Button type="button" variant="outline" onClick={() => open({ kind: "rechazar", payableId: p.id })}>
                      Rechazar
                    </Button>
                    <Button type="button" onClick={() => actions.approve(p)}>
                      Aprobar ({formatMoney(p.amount)})
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {porRevisar.length > 0 ? (
          <section aria-label="Pagos hechos por revisar">
            <h3 className="text-meta font-semibold text-text-2">Pagos hechos por revisar · {porRevisar.length}</h3>
            <p className="text-meta text-text-2">La plata ya salió; ya cuenta en el balance.</p>
            <ul className="mt-2 flex flex-col gap-3">
              {porRevisar.map((r) => (
                <li key={r.settlementId} className="flex flex-col gap-2 border border-border-control p-3">
                  <div className="flex items-start gap-3">
                    <CategoryIcon kind={r.cat} />
                    <div className="min-w-0 flex-1">
                      <p className="text-body font-semibold text-ink">{r.partyName || r.concept}</p>
                      <p className="text-meta text-text-2">
                        {r.concept} · {EXPENSE_CAT_META[r.cat].label}
                      </p>
                      <p className="text-meta text-text-2">
                        Pagado por {r.recordedBy} · {formatShortDate(r.date)}
                      </p>
                      {!r.photo ? (
                        <p className="text-meta font-semibold text-status-maintenance-text">Sin soporte</p>
                      ) : null}
                    </div>
                    <p className="tabular font-heading text-figure font-bold text-ink">{formatMoney(r.amount)}</p>
                  </div>
                  <ViewSupportButton obligationId={r.obligationId} />
                  <div className="flex flex-col-reverse gap-2 sm:grid sm:grid-cols-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => open({ kind: "anular", settlementId: r.settlementId, amount: r.amount })}
                    >
                      Anular pago
                    </Button>
                    <Button type="button" onClick={() => actions.review(r)}>
                      Marcar revisado
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </>
  );
}
