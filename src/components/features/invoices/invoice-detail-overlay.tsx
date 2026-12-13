"use client";

import { useState } from "react";
import Link from "next/link";
import { Camera, Check, Phone } from "lucide-react";
import { cn } from "@/lib/utils";
import { useIsDesktop } from "@/lib/use-is-desktop";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import type { Client, InvoiceView, Payment } from "@/lib/excaval/types";
import { formatShortDate } from "@/lib/excaval/dates";
import { formatMoney } from "@/lib/excaval/money";
import { Money } from "@/components/shared/money";
import { AbonoForm } from "./abono-form";
import { contactHistoryLine } from "@/lib/excaval/whatsapp";
import { UploadSupportButton, ViewSupportButton, WhatsAppButton } from "@/components/features/anotar/support-buttons";
import { useExcavalData } from "@/lib/excaval/data-context";
import { canWrite } from "@/lib/excaval/data";
import {
  StatusBadge,
  invoiceStatusLabel,
  invoiceStatusTone,
} from "@/components/shared/status-badge";

function DetailHeader({ invoice }: { invoice: InvoiceView }) {
  return (
    <div className="flex min-h-16 items-center border-b border-divider py-3 pr-16 pl-4">
      <span className="text-meta font-semibold text-text-2">Factura {invoice.reference}</span>
    </div>
  );
}

function DetailBody({
  invoice,
  client,
  payments,
  onMarkPaid,
  onAddAbono,
  onPartial,
}: {
  invoice: InvoiceView;
  client: Client;
  payments: Payment[];
  onMarkPaid: (id: string) => void;
  onAddAbono: (id: string, amount: number, note?: string) => void;
  /** Si se da, "Pagó una parte" abre el flujo completo "Me pagaron" (con fecha, medio y comprobante). */
  onPartial?: (id: string) => void;
}) {
  const [showAbonoForm, setShowAbonoForm] = useState(false);
  const writer = canWrite(useExcavalData((d) => d.me.role));

  const pending = invoice.status !== "PAID";
  const invoicePayments = payments.filter((p) => p.invoiceId === invoice.id);
  const { paidAmount, remaining } = invoice;
  const paidPct = invoice.amount > 0 ? Math.min(100, Math.round((paidAmount / invoice.amount) * 100)) : 0;

  function handleAbonoSubmit(amount: number, note?: string) {
    onAddAbono(invoice.id, amount, note);
    setShowAbonoForm(false);
  }

  return (
    <div className="flex flex-col gap-4 overflow-y-auto p-4">
      <div>
        <h2 className="font-heading text-figure font-bold text-ink">{client.name}</h2>
        <p className="mt-1 text-body text-text-2">{invoice.concept}</p>
      </div>

      <div className={cn("border border-ink p-4", pending ? "bg-accent-100" : "bg-surface")}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-label font-semibold text-text-2">
            {pending ? "Falta por cobrar" : "Total de la factura"}
          </span>
          <StatusBadge tone={invoiceStatusTone(invoice)}>
            {invoiceStatusLabel(invoice)}
          </StatusBadge>
        </div>
        <div className="tabular mt-1 font-heading text-title font-bold text-ink">
          <Money value={pending ? remaining : invoice.amount} />
        </div>
        {pending ? (
          <p className="text-meta text-text-2">
            Total de la factura: <Money value={invoice.amount} />
          </p>
        ) : null}

        {pending && paidAmount > 0 ? (
          <div className="mt-3 border-t border-divider pt-3">
            <div className="flex items-center justify-between text-meta text-accent-ink">
              <span>
                Abonó <Money value={paidAmount} /> de <Money value={invoice.amount} />
              </span>
              <span className="tabular">{paidPct}%</span>
            </div>
            <div className="mt-1.5 h-2 border border-ink bg-paper">
              <div className="h-full bg-ink" style={{ width: `${paidPct}%` }} />
            </div>
          </div>
        ) : null}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <span className="text-label font-semibold text-text-2">Fecha</span>
          <p className="mt-0.5 text-body text-ink">{invoice.dateLabel}</p>
        </div>
        <div>
          <span className="text-label font-semibold text-text-2">Vencimiento</span>
          <p
            className={cn(
              "mt-0.5 text-body",
              invoice.overdue ? "font-semibold text-status-maintenance-text" : "text-ink"
            )}
          >
            {invoice.dueLabel}
          </p>
        </div>
      </div>

      {invoicePayments.length > 0 ? (
        <div>
          <h3 className="text-label font-semibold text-text-2">Pagos recibidos</h3>
          <div className="mt-1.5 flex flex-col gap-1.5">
            {invoicePayments.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-3 border border-divider p-3 text-meta"
              >
                <span className="text-text-2">
                  {formatShortDate(p.date)}
                  {p.note ? ` · ${p.note}` : ""}
                </span>
                <span className="tabular shrink-0 font-semibold text-ink">
                  {formatMoney(p.amount)}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {invoice.contacts && invoice.contacts.length > 0 ? (
        <div>
          <p className="text-meta font-semibold text-text-2">Gestión de cobro</p>
          <ul className="mt-1 flex flex-col gap-1">
            {invoice.contacts.map((c) => (
              <li key={c.at} className="text-meta text-ink">
                {contactHistoryLine(c)}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="flex items-center gap-3 border border-divider bg-surface p-3">
        <div aria-hidden className="flex h-14 w-14 shrink-0 items-center justify-center border border-border-control bg-paper">
          <Camera className="h-6 w-6 text-ink" strokeWidth={1.8} />
        </div>
        <div>
          <p className="text-body font-semibold text-ink">Foto de la factura</p>
          <p className="mt-0.5 text-meta text-text-2">
            {invoice.photo ? "Hay foto de la factura" : "Todavía no hay foto de la factura."}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {invoice.photo ? (
              <ViewSupportButton obligationId={invoice.id} />
            ) : (
              <UploadSupportButton obligationId={invoice.id} label="Subir foto de la factura" />
            )}
          </div>
        </div>
      </div>

      {pending && writer ? <WhatsAppButton invoice={invoice} className="w-full" /> : null}

      {!writer ? null : pending && showAbonoForm ? (
        <AbonoForm max={remaining} onSubmit={handleAbonoSubmit} onCancel={() => setShowAbonoForm(false)} />
      ) : pending ? (
        <div className="flex flex-col gap-2">
          <Button type="button" size="lg" onClick={() => onMarkPaid(invoice.id)}>
            <Check aria-hidden strokeWidth={2.4} />
            Ya pagó todo
          </Button>
          <Button type="button" variant="outline" onClick={() => (onPartial ? onPartial(invoice.id) : setShowAbonoForm(true))}>
            Pagó una parte: anotar abono
          </Button>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-2">
        <Button
          variant="outline"
          render={<Link href={`/clientes?cliente=${client.id}`} />}
          nativeButton={false}
        >
          Ver cliente
        </Button>
        <Button
          variant="outline"
          render={<a href={`tel:${client.phone.replace(/\s+/g, "")}`} />}
          nativeButton={false}
        >
          <Phone aria-hidden strokeWidth={1.8} />
          Llamar
        </Button>
      </div>
    </div>
  );
}

interface InvoiceDetailOverlayProps {
  invoice: InvoiceView | null;
  client: Client | null;
  payments: Payment[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onMarkPaid: (id: string) => void;
  onAddAbono: (id: string, amount: number, note?: string) => void;
  /** Si se da, "Pagó una parte" abre el flujo completo "Me pagaron" (con fecha, medio y comprobante). */
  onPartial?: (id: string) => void;
}

/** Hoja de detalle de factura: Sheet (bottom) en móvil, Dialog centrado en escritorio. */
export function InvoiceDetailOverlay({
  invoice,
  client,
  payments,
  open,
  onOpenChange,
  onMarkPaid,
  onAddAbono,
  onPartial,
}: InvoiceDetailOverlayProps) {
  const isDesktop = useIsDesktop();
  if (!invoice || !client) return null;

  return (
    <>
      <Sheet open={open && isDesktop === false} onOpenChange={onOpenChange}>
        <SheetContent
            overlayClassName="lg:hidden"
          side="bottom"
          className="max-h-[92%] gap-0 rounded-none border-t-[3px] border-accent-500 bg-paper p-0 shadow-none lg:hidden"
        >
          <DetailHeader invoice={invoice} />
          <DetailBody
            key={invoice.id}
            invoice={invoice}
            client={client}
            payments={payments}
            onMarkPaid={onMarkPaid}
            onAddAbono={onAddAbono}
            onPartial={onPartial}
          />
        </SheetContent>
      </Sheet>

      <Dialog open={open && isDesktop === true} onOpenChange={onOpenChange}>
        <DialogContent overlayClassName="hidden lg:block" className="hidden max-h-[88%] max-w-[480px] gap-0 overflow-y-auto rounded-none border border-ink border-t-[3px] border-t-accent-500 bg-paper p-0 shadow-[0_24px_60px_rgba(20,20,20,.35)] ring-0 sm:max-w-[480px] lg:grid">
          <DetailHeader invoice={invoice} />
          <DetailBody
            key={invoice.id}
            invoice={invoice}
            client={client}
            payments={payments}
            onMarkPaid={onMarkPaid}
            onAddAbono={onAddAbono}
            onPartial={onPartial}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
