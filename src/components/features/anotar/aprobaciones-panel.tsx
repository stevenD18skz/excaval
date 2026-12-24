"use client";

import { Button } from "@/components/ui/button";
import { FormBody, FormHeader } from "@/components/features/forms/form-kit";
import { CategoryIcon } from "@/components/shared/category-icon";
import { EmptyState } from "@/components/shared/empty-state";
import { ListGroup, ListRow } from "@/components/shared/list";
import { useExcavalData } from "@/lib/excaval/data-context";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { formatMoney } from "@/lib/excaval/money";
import { dueLabel, formatShortDate, today } from "@/lib/excaval/dates";
import { FREQUENCY_LABEL } from "@/lib/excaval/types";
import { usePanel } from "./panel-context";
import { ViewSupportButton } from "./support-buttons";
import { useConfirmPayments } from "./use-confirm";

/**
 * Bandeja del socio (D-014): "Por aprobar" = la plata no ha salido, el pago
 * espera visto bueno. "Por revisar" = la secretaria ya pagó; solo se revisa.
 */
export function AprobacionesPanel() {
  const porAprobar = useExcavalData((d) => d.payables.filter((p) => p.awaitingApproval));
  const porRevisar = useExcavalData((d) => d.reviews);
  const actions = useExcavalActions();
  const confirm = useConfirmPayments();
  const { open } = usePanel();
  const hoy = today();

  return (
    <>
      <FormHeader title="Aprobaciones" subtitle="Pagos que esperan el visto bueno de un socio" />
      <FormBody ground>
        {porAprobar.length === 0 && porRevisar.length === 0 ? (
          <EmptyState title="Nada por aprobar ni revisar" text="Estás al día. Los pagos nuevos que necesiten a un socio aparecerán aquí." />
        ) : null}
        {porAprobar.length > 0 ? (
          <ListGroup title="Por aprobar" meta="La plata no ha salido">
            {porAprobar.map((p) => (
              <ListRow
                key={p.id}
                leading={<CategoryIcon kind={p.cat} />}
                title={p.partyName || p.concept}
                sub={[p.partyName ? p.concept : null, p.machineCode === "—" || p.concept.includes(p.machineCode) ? null : p.machineCode, `Anotó ${p.createdBy}`]
                  .filter(Boolean)
                  .join(" · ")}
                note={[dueLabel(p.dueOn, hoy), p.photo ? null : "Sin foto del recibo"].filter(Boolean).join(" · ")}
                noteTone={p.dueOn < hoy || !p.photo ? "danger" : "plain"}
                amount={formatMoney(p.amount)}
                amountSub={p.frequency ? FREQUENCY_LABEL[p.frequency].toLowerCase() : undefined}
                action={
                  <Decision
                    yes={{ label: `Aprobar ${formatMoney(p.amount)}`, onClick: () => confirm.approve(p) }}
                    no={{ label: "No aprobar", onClick: () => open({ kind: "rechazar", payableId: p.id }) }}
                    obligationId={p.id}
                  />
                }
              />
            ))}
          </ListGroup>
        ) : null}
        {porRevisar.length > 0 ? (
          <ListGroup title="Por revisar" meta="Ya se pagaron">
            {porRevisar.map((r) => (
              <ListRow
                key={r.settlementId}
                leading={<CategoryIcon kind={r.cat} />}
                title={r.partyName || r.concept}
                sub={`${r.partyName ? `${r.concept} · ` : ""}Pagó ${r.recordedBy} el ${formatShortDate(r.date)}`}
                note={r.photo ? undefined : "Sin foto del recibo"}
                noteTone="danger"
                amount={formatMoney(r.amount)}
                action={
                  <Decision
                    yes={{ label: "Está bien", onClick: () => void actions.review(r) }}
                    no={{ label: "Anular pago", onClick: () => open({ kind: "anular", settlementId: r.settlementId, amount: r.amount }) }}
                    obligationId={r.obligationId}
                  />
                }
              />
            ))}
          </ListGroup>
        ) : null}
      </FormBody>
    </>
  );
}

function Decision({
  yes,
  no,
  obligationId,
}: {
  yes: { label: string; onClick: () => void };
  no: { label: string; onClick: () => void };
  obligationId: string;
}) {
  return (
    <div className="flex flex-col gap-3">
      <ViewSupportButton obligationId={obligationId} />
      <Button type="button" onClick={yes.onClick}>
        {yes.label}
      </Button>
      <Button type="button" variant="outline" onClick={no.onClick}>
        {no.label}
      </Button>
    </div>
  );
}
