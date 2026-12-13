import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { InvoiceView } from "@/lib/excaval/types";
import { Money } from "@/components/shared/money";
import { formatMoney } from "@/lib/excaval/money";
import {
  StatusBadge,
  invoiceStatusLabel,
  invoiceStatusTone,
} from "@/components/shared/status-badge";

interface InvoiceCardProps {
  invoice: InvoiceView;
  clientName: string;
  href: string;
  /** Botones de acción debajo de la tarjeta (fuera del enlace). */
  actions?: ReactNode;
}

/** Tarjeta de factura móvil: el cliente es el título; el número de factura, un dato más (D-012). */
export function InvoiceCard({ invoice, clientName, href, actions }: InvoiceCardProps) {
  const { paidAmount } = invoice;
  const pending = invoice.status !== "PAID";
  const paidPct =
    paidAmount > 0 && invoice.amount > 0
      ? Math.min(100, Math.round((paidAmount / invoice.amount) * 100))
      : 0;

  return (
    <div className="flex flex-col border border-divider">
    <Link href={href} className="flex flex-col gap-2 p-4 active:bg-surface">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-section font-semibold text-ink">{clientName}</h3>
        <StatusBadge tone={invoiceStatusTone(invoice)}>{invoiceStatusLabel(invoice)}</StatusBadge>
      </div>
      <p className="text-meta text-text-2">{invoice.concept}</p>
      <p className="text-meta text-text-3">
        Factura {invoice.reference} · {invoice.dateLabel}
      </p>

      {pending && paidPct > 0 ? (
        <div>
          <div className="flex items-center justify-between text-meta text-accent-ink">
            <span>
              Abonó {formatMoney(paidAmount)} de {formatMoney(invoice.amount)}
            </span>
            <span>{paidPct}%</span>
          </div>
          <div className="mt-1 h-2 border border-ink bg-paper">
            <div className="h-full bg-ink" style={{ width: `${paidPct}%` }} />
          </div>
        </div>
      ) : null}

      <div className="flex items-end justify-between gap-3 border-t border-divider pt-2">
        <span className="flex flex-col">
          <span className="text-label text-text-3">{pending ? "Falta por cobrar" : "Total"}</span>
          <span className="tabular font-heading text-figure font-bold text-ink">
            <Money value={pending ? invoice.remaining : invoice.amount} />
          </span>
        </span>
        <span className="flex items-center gap-1 pb-1">
          <span
            className={cn(
              "text-right text-meta",
              invoice.overdue ? "font-semibold text-status-maintenance-text" : "text-text-3"
            )}
          >
            {invoice.dueLabel}
          </span>
          <ChevronRight aria-hidden className="h-5 w-5 shrink-0 text-text-3" strokeWidth={1.8} />
        </span>
      </div>
    </Link>
    {actions ? <div className="flex flex-col gap-2 border-t border-divider p-3">{actions}</div> : null}
    </div>
  );
}
