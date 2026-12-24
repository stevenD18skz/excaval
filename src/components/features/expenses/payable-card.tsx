"use client";

import { Repeat, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CategoryIcon } from "@/components/shared/category-icon";
import { DueChip } from "@/components/shared/due-chip";
import { Chip, ItemCard } from "@/components/shared/item-card";
import { Plate } from "@/components/shared/plate";
import { StatusBadge, type StatusTone } from "@/components/shared/status-badge";
import { usePanel } from "@/components/features/anotar/panel-context";
import { useConfirmPayments } from "@/components/features/anotar/use-confirm";
import { useExcavalData } from "@/lib/excaval/data-context";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { addDays, today } from "@/lib/excaval/dates";
import { formatMoney } from "@/lib/excaval/money";
import { EXPENSE_CAT_META, FREQUENCY_LABEL, type Payable } from "@/lib/excaval/types";

export function payableStatus(p: Payable, hoy: string): { tone: StatusTone; label: string } {
  if (p.awaitingApproval) return { tone: "available", label: "Por aprobar" };
  if (p.dueOn < hoy) return { tone: "maintenance", label: "Vencido" };
  if (p.dueOn <= addDays(hoy, 7)) return { tone: "available", label: "Vence pronto" };
  return { tone: "off", label: "Por pagar" };
}

/** Algo por pagar: a quién, cuánto falta y cuándo vence. Lo demás, en su ficha. */
export function PayableCard({ payable: p, quickPay = false }: { payable: Payable; quickPay?: boolean }) {
  const hoy = today();
  const { open } = usePanel();
  const { canWrite } = useExcavalActions();
  const role = useExcavalData((d) => d.me.role);
  const confirm = useConfirmPayments();
  const cat = EXPENSE_CAT_META[p.cat].label;

  return (
    <ItemCard
      onClick={() => open({ kind: "cuenta", payableId: p.id })}
      leading={<CategoryIcon kind={p.cat} />}
      title={p.partyName || p.concept}
      sub={p.partyName ? p.concept : cat}
      amount={formatMoney(p.remaining)}
      progress={
        p.paid > 0
          ? { pct: (p.paid / p.amount) * 100, tone: "out", text: `Pagaste ${formatMoney(p.paid)} de ${formatMoney(p.amount)}` }
          : undefined
      }
      chips={
        <>
          <DueChip dueOn={p.dueOn} hoy={hoy} />
          {p.machineCode !== "—" ? <Plate>{p.machineCode}</Plate> : null}
          {p.frequency ? <Chip icon={<Repeat aria-hidden />}>{FREQUENCY_LABEL[p.frequency]}</Chip> : null}
          {p.awaitingApproval && !quickPay ? <StatusBadge tone="available">Por aprobar</StatusBadge> : null}
          {p.awaitingApproval ? <Chip icon={<UserRound aria-hidden />}>Anotó {p.createdBy}</Chip> : null}
        </>
      }
      action={
        quickPay && p.awaitingApproval && role === "owner" ? (
          <Button type="button" onClick={() => confirm.approve(p)} aria-label={`Aprobar ${formatMoney(p.amount)} para ${p.partyName || p.concept}`}>
            Aprobar
          </Button>
        ) : quickPay && canWrite && !p.awaitingApproval ? (
          <Button type="button" variant="outline" onClick={() => open({ kind: "ya-pague", payableId: p.id })} aria-label={`Ya pagué ${p.partyName || p.concept}`}>
            Ya pagué
          </Button>
        ) : undefined
      }
    />
  );
}
