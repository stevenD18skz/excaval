import Link from "next/link";
import type React from "react";
import { cn } from "@/lib/utils";
import type { InvoiceView } from "@/lib/excaval/types";
import { Button } from "@/components/ui/button";
import { ContactLine } from "@/components/features/anotar/support-buttons";
import { Money } from "@/components/shared/money";
import { formatMoney } from "@/lib/excaval/money";
import {
  StatusBadge,
  invoiceStatusLabel,
  invoiceStatusTone,
} from "@/components/shared/status-badge";

interface InvoiceRowProps {
  invoice: InvoiceView;
  clientName: string;
  detailHref: string;
  onMarkPaid: (id: string) => void;
  /** Acciones extra (Abonaron, WhatsApp), solo si quien mira puede anotar. */
  extra?: React.ReactNode;
  canWrite?: boolean;
}

/** Fila de factura de escritorio: cliente como título, estado con icono y acciones a la vista. */
export function InvoiceRow({ invoice, clientName, detailHref, onMarkPaid, extra, canWrite = true }: InvoiceRowProps) {
  const { paidAmount } = invoice;
  const pending = invoice.status !== "PAID";
  return (
    <div className="flex items-center gap-4 border-b border-divider px-4 py-3 last:border-b-0">
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-section font-semibold text-ink">{clientName}</span>
          <StatusBadge tone={invoiceStatusTone(invoice)}>{invoiceStatusLabel(invoice)}</StatusBadge>
        </span>
        <span className="block truncate text-meta text-text-2">
          {invoice.concept} · Factura {invoice.reference}
        </span>
        {pending ? <ContactLine invoice={invoice} /> : null}
        {pending && paidAmount > 0 ? (
          <span className="block text-meta text-accent-ink">
            Abonó {formatMoney(paidAmount)} de {formatMoney(invoice.amount)}
          </span>
        ) : null}
      </span>
      <span
        className={cn(
          "w-[150px] shrink-0 text-right text-meta",
          invoice.overdue ? "font-semibold text-status-maintenance-text" : "text-text-3"
        )}
      >
        {invoice.dueLabel}
      </span>
      <span className="w-[160px] shrink-0 text-right">
        <span className="tabular block font-heading text-figure font-bold text-ink">
          <Money value={pending ? invoice.remaining : invoice.amount} />
        </span>
        <span className="block text-label text-text-3">
          {pending ? "falta por cobrar" : "total"}
        </span>
      </span>
      <span className="flex w-[420px] shrink-0 flex-wrap items-center justify-end gap-2">
        {pending && canWrite ? extra : null}
        {pending && canWrite ? (
          <Button type="button" onClick={() => onMarkPaid(invoice.id)}>
            Ya pagó todo
          </Button>
        ) : null}
        <Button variant="outline" render={<Link href={detailHref} />} nativeButton={false}>
          Ver factura
        </Button>
      </span>
    </div>
  );
}
