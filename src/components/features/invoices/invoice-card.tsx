"use client";

import { CheckCircle2, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DueChip } from "@/components/shared/due-chip";
import { Chip, InitialsTile, ItemCard } from "@/components/shared/item-card";
import { Plate } from "@/components/shared/plate";
import { StatusBadge } from "@/components/shared/status-badge";
import { usePanel } from "@/components/features/anotar/panel-context";
import { ContactLine, WhatsAppButton } from "@/components/features/anotar/support-buttons";
import { useConfirmPayments } from "@/components/features/anotar/use-confirm";
import { today } from "@/lib/excaval/dates";
import { formatMoney } from "@/lib/excaval/money";
import type { InvoiceView } from "@/lib/excaval/types";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";

/** Una factura completa: quién, cuánto falta, cuánto abonó, cuándo vence y todo lo que se puede hacer con ella. */
export function InvoiceCard({ invoice: inv, clientName, href }: { invoice: InvoiceView; clientName: string; href: string }) {
  const { open } = usePanel();
  const { canWrite } = useExcavalActions();
  const confirm = useConfirmPayments();
  const paid = inv.status === "PAID";

  return (
    <ItemCard
      leading={<InitialsTile name={clientName} />}
      title={clientName}
      sub={inv.concept}
      amount={formatMoney(paid ? inv.amount : inv.remaining)}
      amountLabel={paid ? "pagada" : "falta por cobrar"}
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
          <Chip icon={<FileText aria-hidden />}>
            {inv.reference}, {inv.dateLabel}
          </Chip>
        </>
      }
      foot={paid ? undefined : <ContactLine invoice={inv} />}
      actions={
        paid || !canWrite ? undefined : (
          <>
            <WhatsAppButton invoice={inv} primary={inv.overdue} compact />
            <Button type="button" variant="outline" onClick={() => confirm.paidInFull(inv)} aria-label={`Ya pagó todo ${clientName}, ${inv.reference}`}>
              Ya pagó todo
            </Button>
            <Button type="button" variant="outline" onClick={() => open({ kind: "me-pagaron", invoiceId: inv.id })} aria-label={`Abonaron ${clientName}, ${inv.reference}`}>
              Abonaron
            </Button>
          </>
        )
      }
      detail={{ label: "Ver factura", name: `${clientName}, ${inv.reference}`, href }}
    />
  );
}
