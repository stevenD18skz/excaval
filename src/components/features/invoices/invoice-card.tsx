"use client";

import Link from "@/components/shared/enlace";
import { CheckCheck, CheckCircle2, CircleDollarSign, FileText, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DueChip } from "@/components/shared/due-chip";
import { Chip, InitialsTile, ItemCard } from "@/components/shared/item-card";
import { keep } from "@/components/shared/list";
import { Plate } from "@/components/shared/plate";
import { StatusBadge } from "@/components/shared/status-badge";
import { usePanel } from "@/components/features/anotar/panel-context";
import { ContactLine, WhatsAppButton } from "@/components/features/anotar/support-buttons";
import { useConfirmPayments } from "@/components/features/anotar/use-confirm";
import { today } from "@/lib/excaval/dates";
import { formatMoney } from "@/lib/excaval/money";
import type { InvoiceView } from "@/lib/excaval/types";
import type { ClientBalance } from "@/lib/excaval/use-views";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";

/** Una factura completa: quién, cuánto falta, cuánto abonó, cuándo vence y todo lo que se puede hacer con ella. */
export function InvoiceCard({ invoice: inv, balance, href }: { invoice: InvoiceView; balance?: ClientBalance; href: string }) {
  const client = balance?.client;
  const clientName = client?.name ?? "Cliente";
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
      foot={
        paid ? undefined : (
          <div className="flex flex-col gap-1">
            <ContactLine invoice={inv} />
            <div className="flex flex-wrap items-center gap-x-4 *:relative *:z-10">
              {client?.phone ? (
                <a href={`tel:${client.phone.replace(/\s+/g, "")}`} className="tabular inline-flex min-h-12 items-center gap-2 text-meta font-semibold text-ink underline underline-offset-4">
                  <Phone aria-hidden className="h-5 w-5 shrink-0" />
                  <span>
                    <span className="sr-only">Llamar a </span>
                    {client.contact ? `${client.contact.split(" ")[0]}, ` : ""}
                    {keep(client.phone)}
                  </span>
                </a>
              ) : null}
              {balance && balance.conSaldo > 1 ? (
                <Link href={`/clientes?cliente=${inv.clientId}`} className="tabular inline-flex min-h-12 items-center text-meta text-text-2 underline underline-offset-4">
                  Debe {formatMoney(balance.debe)} en {balance.conSaldo} facturas
                </Link>
              ) : null}
            </div>
          </div>
        )
      }
      actions={
        paid || !canWrite ? undefined : (
          <>
            <WhatsAppButton invoice={inv} primary={inv.overdue} compact />
            <Button type="button" variant="secondary" onClick={() => confirm.paidInFull(inv)} aria-label={`Ya pagó todo ${clientName}, ${inv.reference}`}>
              <CheckCheck aria-hidden /> Ya pagó todo
            </Button>
            <Button type="button" variant="secondary" onClick={() => open({ kind: "me-pagaron", invoiceId: inv.id })} aria-label={`Abonaron ${clientName}, ${inv.reference}`}>
              <CircleDollarSign aria-hidden /> Abonaron
            </Button>
          </>
        )
      }
      detail={{ label: "Ver factura", name: `${clientName}, ${inv.reference}`, href }}
    />
  );
}
