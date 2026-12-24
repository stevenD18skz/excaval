"use client";

import Link from "next/link";
import { Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ActionBar, FormBody, FormHeader } from "@/components/features/forms/form-kit";
import { DetailFigure, FactList } from "@/components/shared/detail";
import { DetailMissing, DetailOverlay } from "@/components/shared/detail-overlay";
import { ListGroup, ListRow } from "@/components/shared/list";
import { SectionLabel } from "@/components/shared/section-label";
import { StatusBadge, invoiceStatusLabel, invoiceStatusTone } from "@/components/shared/status-badge";
import { UploadSupportButton, ViewSupportButton, WhatsAppButton } from "@/components/features/anotar/support-buttons";
import { usePanel } from "@/components/features/anotar/panel-context";
import { useConfirmPayments } from "@/components/features/anotar/use-confirm";
import { canWrite } from "@/lib/excaval/data";
import { useExcavalData } from "@/lib/excaval/data-context";
import { formatShortDate } from "@/lib/excaval/dates";
import { formatMoney } from "@/lib/excaval/money";
import { useInvoiceViews } from "@/lib/excaval/use-views";
import { contactHistoryLine } from "@/lib/excaval/whatsapp";

/** Ficha de una factura (`?factura=`): saldo, pagos recibidos y todo lo que se puede hacer con ella. */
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
  const paidPct = invoice.amount > 0 ? Math.min(100, Math.round((invoice.paidAmount / invoice.amount) * 100)) : 0;

  return (
    <>
      <FormHeader title={client?.name ?? "Cliente"} subtitle={`Factura ${invoice.reference}`} />
      <FormBody>
        <DetailFigure
          label={pending ? "Falta por cobrar" : "Pagada completa"}
          value={formatMoney(pending ? invoice.remaining : invoice.amount)}
          badge={<StatusBadge tone={invoiceStatusTone(invoice)}>{invoiceStatusLabel(invoice)}</StatusBadge>}
          progress={
            pending && invoice.paidAmount > 0
              ? { pct: paidPct, text: `Abonó ${formatMoney(invoice.paidAmount)} de ${formatMoney(invoice.amount)}` }
              : undefined
          }
        />
        {pending && writer ? <WhatsAppButton invoice={invoice} className="w-full" /> : null}
        <FactList
          items={[
            { label: "Vencimiento", value: invoice.dueLabel, tone: invoice.overdue ? "danger" : undefined },
            { label: "Fecha", value: invoice.dateLabel },
            { label: "Concepto", value: invoice.concept },
            { label: "Máquina", value: invoice.machineCode !== "—" ? invoice.machineCode : null },
          ]}
        />
        {payments.length > 0 ? (
          <div>
            <SectionLabel as="h3">Pagos recibidos</SectionLabel>
            <ListGroup className="-mx-4 mt-1">
              {payments.map((p) => (
                <ListRow
                  key={p.id}
                  title={formatShortDate(p.date)}
                  sub={p.note}
                  amount={`+ ${formatMoney(p.amount)}`}
                  amountClassName="text-status-working-text"
                  className="min-h-12"
                />
              ))}
            </ListGroup>
          </div>
        ) : null}
        {invoice.contacts && invoice.contacts.length > 0 ? (
          <div>
            <SectionLabel as="h3">Cobros por WhatsApp</SectionLabel>
            <ul className="mt-1 flex flex-col gap-1">
              {invoice.contacts.map((c) => (
                <li key={c.at} className="text-meta text-text-2">
                  {contactHistoryLine(c)}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <div className="flex flex-wrap gap-2">
          {invoice.photo ? (
            <ViewSupportButton obligationId={invoice.id} />
          ) : (
            <UploadSupportButton obligationId={invoice.id} label="Subir foto de la factura" />
          )}
          {client?.phone ? (
            <Button variant="outline" render={<a href={`tel:${client.phone.replace(/\s+/g, "")}`} />} nativeButton={false}>
              <Phone aria-hidden /> Llamar
            </Button>
          ) : null}
          {client ? (
            <Button variant="outline" render={<Link href={`/clientes?cliente=${client.id}`} />} nativeButton={false}>
              Ver cliente
            </Button>
          ) : null}
        </div>
      </FormBody>
      {pending && writer ? (
        <ActionBar>
          <Button type="button" size="lg" onClick={() => confirm.paidInFull(invoice)}>
            Ya pagó todo
          </Button>
          <Button type="button" variant="outline" onClick={() => open({ kind: "me-pagaron", invoiceId: invoice.id })}>
            Pagó una parte
          </Button>
        </ActionBar>
      ) : null}
    </>
  );
}
