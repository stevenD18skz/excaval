"use client";

import { CalendarX2, Check, FileText, Repeat, UserRound, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CategoryIcon } from "@/components/shared/category-icon";
import { DueChip } from "@/components/shared/due-chip";
import { Chip, ItemCard } from "@/components/shared/item-card";
import { Plate } from "@/components/shared/plate";
import { StatusBadge, type StatusTone } from "@/components/shared/status-badge";
import { usePanel } from "@/components/features/anotar/panel-context";
import { ParecidoNotice } from "@/components/features/anotar/parecido-notice";
import { UploadSupportButton, ViewSupportButton } from "@/components/features/anotar/support-buttons";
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

/** Algo por pagar, completo: a quién, cuánto falta, cuándo vence, quién lo anotó y todo lo que se puede hacer. */
export function PayableCard({ payable: p }: { payable: Payable }) {
  const hoy = today();
  const { open } = usePanel();
  const actions = useExcavalActions();
  const role = useExcavalData((d) => d.me.role);
  const confirm = useConfirmPayments();
  const cat = EXPENSE_CAT_META[p.cat].label;
  const quien = p.partyName || p.concept;
  const sub = [cat, p.partyName ? p.concept : null].filter((t) => t && t !== quien && !quien.startsWith(t)).join(" · ");

  return (
    <ItemCard
      leading={<CategoryIcon kind={p.cat} />}
      title={quien}
      sub={sub || undefined}
      amount={formatMoney(p.remaining)}
      amountLabel={p.awaitingApproval ? "por aprobar" : "falta por pagar"}
      progress={
        p.paid > 0
          ? { pct: (p.paid / p.amount) * 100, tone: "out", text: `Pagaste ${formatMoney(p.paid)} de ${formatMoney(p.amount)}` }
          : undefined
      }
      chips={
        <>
          <DueChip dueOn={p.dueOn} hoy={hoy} />
          {p.awaitingApproval ? <StatusBadge tone="available">Por aprobar</StatusBadge> : null}
          {p.machineCode !== "—" ? <Plate>{p.machineCode}</Plate> : null}
          {p.frequency ? <Chip icon={<Repeat aria-hidden />}>{FREQUENCY_LABEL[p.frequency]}</Chip> : null}
          {p.reference ? <Chip icon={<FileText aria-hidden />}>{p.reference}</Chip> : null}
        </>
      }
      foot={
        <>
        <ParecidoNotice payable={p} />
        <p className="flex items-start gap-1.5 text-meta text-text-3">
          <UserRound aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Anotó {p.createdBy}
            {p.approvedBy ? `, aprobó ${p.approvedBy}` : ""}
          </span>
        </p>
        </>
      }
      actions={
        <>
          {p.awaitingApproval && role === "owner" ? (
            <>
              <Button type="button" onClick={() => confirm.approve(p)} aria-label={`Aprobar ${formatMoney(p.amount)} para ${quien}`}>
                <Check aria-hidden /> Aprobar
              </Button>
              <Button type="button" variant="secondary" onClick={() => open({ kind: "rechazar", payableId: p.id })} aria-label={`No aprobar ${quien}`}>
                <X aria-hidden /> No aprobar
              </Button>
            </>
          ) : actions.canWrite && !p.awaitingApproval ? (
            <Button
              type="button"
              variant={p.dueOn < hoy ? "default" : "outline"}
              onClick={() => open({ kind: "ya-pague", payableId: p.id })}
              aria-label={`Ya pagué ${quien}`}
            >
              <Check aria-hidden /> Ya pagué
            </Button>
          ) : null}
          {p.photo ? <ViewSupportButton obligationId={p.id} variant="secondary" /> : <UploadSupportButton obligationId={p.id} variant="secondary" />}
          {p.recurrenceId && role === "owner" && !p.awaitingApproval ? (
            <Button type="button" variant="secondary" onClick={() => confirm.stopRepeating(p)} aria-label={`No repetir más ${quien}`}>
              <CalendarX2 aria-hidden /> No repetir más
            </Button>
          ) : null}
        </>
      }
      detail={{ label: "Ver detalle", name: quien, onClick: () => open({ kind: "cuenta", payableId: p.id }) }}
    />
  );
}
