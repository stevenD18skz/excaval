"use client";

import type { ReactNode } from "react";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormBody, FormHeader } from "@/components/features/forms/form-kit";
import { ExcavalIcon } from "@/components/icons/excaval-icon";
import { CategoryIcon } from "@/components/shared/category-icon";
import { EmptyState } from "@/components/shared/empty-state";
import { CardGroup } from "@/components/shared/item-card";
import { useExcavalData } from "@/lib/excaval/data-context";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { formatMoney } from "@/lib/excaval/money";
import { dueLabel, formatShortDate, today } from "@/lib/excaval/dates";
import { FREQUENCY_LABEL, type ExpenseCat } from "@/lib/excaval/types";
import { cn } from "@/lib/utils";
import { ParecidoNotice } from "./parecido-notice";
import { usePanel } from "./panel-context";
import { SupportPreview } from "./support-preview";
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
          <CardGroup title="Por aprobar" meta={`${formatMoney(porAprobar.reduce((a, p) => a + p.amount, 0))} sin pagar`} min={400}>
            {porAprobar.map((p) => (
              <Caso
                key={p.id}
                kind={p.cat}
                title={p.partyName || p.concept}
                sub={[p.partyName ? p.concept : null, p.machineCode === "—" || p.concept.includes(p.machineCode) ? null : p.machineCode, `Anotó ${p.createdBy} el ${formatShortDate(p.issuedOn)}`]
                  .filter(Boolean)
                  .join(" · ")}
                note={dueLabel(p.dueOn, hoy)}
                late={p.dueOn < hoy}
                amount={p.amount}
                amountSub={p.frequency ? FREQUENCY_LABEL[p.frequency].toLowerCase() : undefined}
                yes={{ label: `Aprobar ${formatMoney(p.amount)}`, onClick: () => confirm.approve(p) }}
                no={{ label: "No aprobar", onClick: () => open({ kind: "rechazar", payableId: p.id }) }}
                obligationId={p.id}
                notice={<ParecidoNotice payable={p} />}
              />
            ))}
          </CardGroup>
        ) : null}
        {porRevisar.length > 0 ? (
          <CardGroup title="Por revisar" meta="Ya se pagaron" min={400}>
            {porRevisar.map((r) => (
              <Caso
                key={r.settlementId}
                kind={r.cat}
                title={r.partyName || r.concept}
                sub={`${r.partyName ? `${r.concept} · ` : ""}Pagó ${r.recordedBy} el ${formatShortDate(r.date)}`}
                amount={r.amount}
                yes={{ label: "Está bien", onClick: () => void actions.review(r) }}
                no={{ label: "Anular pago", onClick: () => open({ kind: "anular", settlementId: r.settlementId, amount: r.amount }) }}
                obligationId={r.obligationId}
              />
            ))}
          </CardGroup>
        ) : null}
      </FormBody>
    </>
  );
}

/**
 * Un pago por decidir (D-053): qué es, cuánto y el recibo a la vista, sin
 * abrirlo aparte. En PC van lado a lado: dos parecidos se comparan de un vistazo.
 */
function Caso({
  kind,
  title,
  sub,
  note,
  late = false,
  amount,
  amountSub,
  yes,
  no,
  obligationId,
  notice,
}: {
  kind: ExpenseCat;
  title: string;
  sub: string;
  note?: string;
  late?: boolean;
  amount: number;
  amountSub?: string;
  yes: { label: string; onClick: () => void };
  no: { label: string; onClick: () => void };
  obligationId: string;
  notice?: ReactNode;
}) {
  const conFoto = useExcavalData((d) => d.attachments.some((a) => a.obligationId === obligationId));
  return (
    <li className="flex flex-col gap-3 rounded-lg bg-paper p-4 shadow-card">
      <div className="flex items-start gap-3">
        <CategoryIcon kind={kind} />
        <div className="min-w-0 flex-1">
          <p className="text-body leading-snug font-semibold text-ink">{title}</p>
          <p className="text-meta text-text-2">{sub}</p>
          {note ? <p className={cn("text-meta font-semibold", late ? "text-status-maintenance-text" : "text-text-2")}>{note}</p> : null}
        </div>
        <div className="shrink-0 text-right">
          <p className="tabular font-heading text-section leading-tight font-bold whitespace-nowrap text-ink">{formatMoney(amount)}</p>
          {amountSub ? <p className="text-label text-text-3">{amountSub}</p> : null}
        </div>
      </div>
      {conFoto ? (
        <SupportPreview obligationId={obligationId} noun="el recibo" />
      ) : (
        <p className="flex min-h-14 items-center gap-3 rounded-lg bg-status-maintenance-bg px-3 text-meta font-semibold text-status-maintenance-text">
          <ExcavalIcon name="sinfoto" className="h-7 w-7" /> Sin foto del recibo
        </p>
      )}
      {notice}
      <div className="mt-auto grid grid-cols-[3fr_2fr] gap-2 *:px-2">
        <Button type="button" onClick={yes.onClick}>
          <Check aria-hidden /> {yes.label}
        </Button>
        <Button type="button" variant="outline" onClick={no.onClick}>
          <X aria-hidden /> {no.label}
        </Button>
      </div>
    </li>
  );
}
