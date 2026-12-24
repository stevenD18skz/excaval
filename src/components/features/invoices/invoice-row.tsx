import { ListRow } from "@/components/shared/list";
import { ProgressBar } from "@/components/shared/progress-bar";
import { ContactLine, WhatsAppButton } from "@/components/features/anotar/support-buttons";
import { formatMoney } from "@/lib/excaval/money";
import type { InvoiceView } from "@/lib/excaval/types";

/** Una factura en la lista: quién, cuánto falta y cuándo vence. Abonos y pagos, en su detalle. */
export function InvoiceRow({
  invoice: inv,
  clientName,
  href,
  collect,
}: {
  invoice: InvoiceView;
  clientName: string;
  href: string;
  /** Deja "Cobrar por WhatsApp" a la vista (solo vencidas; negro en la más atrasada). */
  collect?: "primary" | "secondary";
}) {
  const paid = inv.status === "PAID";
  return (
    <ListRow
      href={href}
      title={clientName}
      sub={`${inv.reference} · ${inv.concept}`}
      note={
        <>
          {inv.dueLabel}
          {!paid && inv.paidAmount > 0 ? (
            <span className="mt-1 block font-normal text-text-2">
              Abonó {formatMoney(inv.paidAmount)}
              <ProgressBar pct={(inv.paidAmount / inv.amount) * 100} className="mt-1" />
            </span>
          ) : null}
        </>
      }
      noteTone={paid ? "good" : inv.overdue ? "danger" : "plain"}
      amount={formatMoney(paid ? inv.amount : inv.remaining)}
      amountSub={!paid && inv.paidAmount > 0 ? `de ${formatMoney(inv.amount)}` : undefined}
      amountClassName={paid ? "text-status-working-text" : undefined}
      action={
        collect ? (
          <div className="flex flex-col gap-2">
            <WhatsAppButton invoice={inv} primary={collect === "primary"} className="w-full" />
            <ContactLine invoice={inv} />
          </div>
        ) : undefined
      }
    />
  );
}
