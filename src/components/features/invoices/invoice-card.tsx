import { CheckCircle2, FileText } from "lucide-react";
import { DueChip } from "@/components/shared/due-chip";
import { Chip, InitialsTile, ItemCard } from "@/components/shared/item-card";
import { Plate } from "@/components/shared/plate";
import { StatusBadge } from "@/components/shared/status-badge";
import { ContactLine, WhatsAppButton } from "@/components/features/anotar/support-buttons";
import { today } from "@/lib/excaval/dates";
import { formatMoney } from "@/lib/excaval/money";
import type { InvoiceView } from "@/lib/excaval/types";

/** Una factura: quién, cuánto falta y cuándo vence. Abonos y pagos, en su ficha. */
export function InvoiceCard({
  invoice: inv,
  clientName,
  href,
  collect,
}: {
  invoice: InvoiceView;
  clientName: string;
  href: string;
  /** Deja "Cobrar" a la vista (solo vencidas; lleno en la más atrasada). */
  collect?: "primary" | "secondary";
}) {
  const paid = inv.status === "PAID";
  return (
    <ItemCard
      href={href}
      leading={<InitialsTile name={clientName} />}
      title={clientName}
      sub={inv.concept}
      amount={formatMoney(paid ? inv.amount : inv.remaining)}
      progress={
        !paid && inv.paidAmount > 0
          ? { pct: (inv.paidAmount / inv.amount) * 100, text: `Abonó ${formatMoney(inv.paidAmount)} de ${formatMoney(inv.amount)}` }
          : undefined
      }
      chips={
        <>
          {paid ? (
            <StatusBadge tone="working" icon={CheckCircle2}>
              {inv.dueLabel}
            </StatusBadge>
          ) : (
            <DueChip dueOn={inv.dueOn} hoy={today()} />
          )}
          {inv.machineCode !== "—" ? <Plate>{inv.machineCode}</Plate> : null}
          <Chip icon={<FileText aria-hidden />}>{inv.reference}</Chip>
        </>
      }
      action={collect ? <WhatsAppButton invoice={inv} primary={collect === "primary"} compact /> : undefined}
      foot={collect ? <ContactLine invoice={inv} /> : undefined}
    />
  );
}
