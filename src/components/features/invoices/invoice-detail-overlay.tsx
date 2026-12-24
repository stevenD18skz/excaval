"use client";

import { CheckCheck, CircleDollarSign, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ActionBar, FormBody, FormHeader } from "@/components/features/forms/form-kit";
import { ContactCard } from "@/components/features/clients/contact-card";
import { MachineTile } from "@/components/features/machines/machine-tile";
import { CategoryIcon } from "@/components/shared/category-icon";
import { DetailColumn, DetailColumns, DetailFigure } from "@/components/shared/detail";
import { DetailMissing, DetailOverlay } from "@/components/shared/detail-overlay";
import { DueTimeline } from "@/components/shared/due-timeline";
import { InitialsTile } from "@/components/shared/item-card";
import { ListGroup, ListRow } from "@/components/shared/list";
import { SectionLabel } from "@/components/shared/section-label";
import { StatusBadge, invoiceStatusLabel, invoiceStatusTone } from "@/components/shared/status-badge";
import { usePanel } from "@/components/features/anotar/panel-context";
import { SupportPreview } from "@/components/features/anotar/support-preview";
import { useConfirmPayments } from "@/components/features/anotar/use-confirm";
import { canWrite } from "@/lib/excaval/data";
import { useExcavalData } from "@/lib/excaval/data-context";
import { formatLongDate, today } from "@/lib/excaval/dates";
import { formatMoney, paidPercent } from "@/lib/excaval/money";
import { useInvoiceViews } from "@/lib/excaval/use-views";
import { contactHistoryLine } from "@/lib/excaval/whatsapp";

/**
 * Ficha de una factura (`?factura=`, D-053): cuánto falta y en qué va, a quién
 * cobrarle, qué máquina trabajó y la factura a la vista.
 */
export function InvoiceDetailOverlay({ invoiceId, onClose }: { invoiceId: string | null; onClose: () => void }) {
  return (
    <DetailOverlay open={!!invoiceId} onClose={onClose}>
      {invoiceId ? <InvoiceDetail key={invoiceId} id={invoiceId} onClose={onClose} /> : null}
    </DetailOverlay>
  );
}

function InvoiceDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const invoice = useInvoiceViews().find((i) => i.id === id);
  const client = useExcavalData((d) => d.clients.find((c) => c.id === invoice?.clientId));
  const payments = useExcavalData((d) => d.payments.filter((p) => p.invoiceId === id));
  const writer = canWrite(useExcavalData((d) => d.me.role));
  const { open } = usePanel();
  const confirm = useConfirmPayments();

  if (!invoice) {
    return (
      <DetailMissing
        title="Factura"
        text="Ya no encontramos esta factura. Es posible que la hayan deshecho."
        action="Ver todas las facturas"
        onAction={onClose}
      />
    );
  }

  const pending = invoice.status !== "PAID";
  const paidPct = paidPercent(invoice.paidAmount, invoice.amount);

  const fechas = payments.map((p) => p.date).sort();

  return (
    <>
      <FormHeader leading={<InitialsTile name={client?.name ?? "Cliente"} />} title={client?.name ?? "Cliente"} subtitle={`Factura ${invoice.reference}`} />
      <FormBody>
        <DetailColumns>
          <DetailColumn>
            <DetailFigure
              label={pending ? "Falta por cobrar" : "Pagada completa"}
              value={formatMoney(pending ? invoice.remaining : invoice.amount)}
              badge={<StatusBadge tone={invoiceStatusTone(invoice)}>{invoiceStatusLabel(invoice)}</StatusBadge>}
              progress={
                pending && invoice.paidAmount > 0
                  ? { pct: paidPct, text: `Abonó ${formatMoney(invoice.paidAmount)} de ${formatMoney(invoice.amount)}` }
                  : undefined
              }
            >
              <DueTimeline
                start={invoice.issuedOn}
                startLabel="Factura"
                due={invoice.dueOn}
                hoy={today()}
                closedOn={pending ? undefined : (invoice.paidOn ?? fechas.at(-1))}
                abonos={pending ? fechas : fechas.slice(0, -1)}
              />
            </DetailFigure>
            {client ? <ContactCard client={client} invoice={invoice} canCollect={pending && writer} /> : null}
            {payments.length > 0 ? (
              <ListGroup title="Pagos recibidos" meta={formatMoney(invoice.paidAmount)}>
                {payments.map((p) => (
                  <ListRow
                    key={p.id}
                    leading={<CategoryIcon kind="income" />}
                    title={formatLongDate(p.date)}
                    sub={p.note}
                    amount={`+ ${formatMoney(p.amount)}`}
                    amountClassName="text-status-working-text"
                    className="items-center"
                  />
                ))}
              </ListGroup>
            ) : null}
          </DetailColumn>
          <DetailColumn>
            <section className="flex flex-col gap-2">
              <SectionLabel as="h3">El trabajo</SectionLabel>
              <p className="text-body font-medium text-ink">{invoice.concept}</p>
              {invoice.machineCode !== "—" ? <MachineTile code={invoice.machineCode} /> : null}
            </section>
            <section className="flex flex-col gap-2">
              <SectionLabel as="h3">Foto de la factura</SectionLabel>
              <SupportPreview obligationId={invoice.id} noun="la factura" optional />
            </section>
            {invoice.contacts && invoice.contacts.length > 0 ? (
              <section>
                <SectionLabel as="h3">Cobros por WhatsApp</SectionLabel>
                <ul className="mt-1 flex flex-col gap-2">
                  {invoice.contacts.map((c) => (
                    <li key={c.at} className="flex items-start gap-2 text-meta text-text-2">
                      <MessageCircle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" /> {contactHistoryLine(c)}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </DetailColumn>
        </DetailColumns>
      </FormBody>
      {pending && writer ? (
        <ActionBar>
          <Button type="button" size="lg" variant={invoice.overdue ? "outline" : "default"} onClick={() => confirm.paidInFull(invoice)}>
            <CheckCheck aria-hidden /> Ya pagó todo
          </Button>
          <Button type="button" size="lg" variant="outline" onClick={() => open({ kind: "me-pagaron", invoiceId: invoice.id })}>
            <CircleDollarSign aria-hidden /> Abonaron
          </Button>
        </ActionBar>
      ) : null}
    </>
  );
}
