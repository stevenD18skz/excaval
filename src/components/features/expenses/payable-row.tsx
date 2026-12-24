"use client";

import { Button } from "@/components/ui/button";
import { ListRow } from "@/components/shared/list";
import { ProgressBar } from "@/components/shared/progress-bar";
import type { StatusTone } from "@/components/shared/status-badge";
import { usePanel } from "@/components/features/anotar/panel-context";
import { useConfirmPayments } from "@/components/features/anotar/use-confirm";
import { useExcavalData } from "@/lib/excaval/data-context";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { addDays, dueLabel, today } from "@/lib/excaval/dates";
import { formatMoney } from "@/lib/excaval/money";
import { EXPENSE_CAT_META, FREQUENCY_LABEL, type Payable } from "@/lib/excaval/types";

export function payableStatus(p: Payable, hoy: string): { tone: StatusTone; label: string } {
  if (p.awaitingApproval) return { tone: "available", label: "Por aprobar" };
  if (p.dueOn < hoy) return { tone: "maintenance", label: "Vencido" };
  if (p.dueOn <= addDays(hoy, 7)) return { tone: "available", label: "Vence pronto" };
  return { tone: "off", label: "Por pagar" };
}

/** "Parqueadero · EX-01" sin repetir lo que el concepto ya dice. */
function detailLine(p: Payable): string {
  const label = EXPENSE_CAT_META[p.cat].label;
  const parts = p.partyName ? [p.concept.startsWith(label) ? p.concept : `${label} · ${p.concept}`] : [label];
  if (p.machineCode !== "—" && !p.concept.includes(p.machineCode)) parts.push(p.machineCode);
  if (p.frequency) parts.push(FREQUENCY_LABEL[p.frequency].toLowerCase());
  return parts.join(" · ");
}

/** Algo por pagar en la lista: a quién, cuánto falta y cuándo vence. Lo demás, en su ficha. */
export function PayableRow({ payable: p, quickPay = false }: { payable: Payable; quickPay?: boolean }) {
  const hoy = today();
  const { open } = usePanel();
  const { canWrite } = useExcavalActions();
  const role = useExcavalData((d) => d.me.role);
  const confirm = useConfirmPayments();
  const late = p.dueOn < hoy;
  return (
    <ListRow
      onClick={() => open({ kind: "cuenta", payableId: p.id })}
      title={p.partyName || p.concept}
      sub={detailLine(p)}
      note={
        <>
          {dueLabel(p.dueOn, hoy)}
          {p.awaitingApproval ? <span className="block font-normal text-text-2">Anotó {p.createdBy}</span> : null}
          {p.paid > 0 ? (
            <span className="mt-1 block font-normal text-text-2">
              Pagaste {formatMoney(p.paid)}
              <ProgressBar pct={(p.paid / p.amount) * 100} tone="out" className="mt-1" />
            </span>
          ) : null}
        </>
      }
      noteTone={late ? "danger" : "plain"}
      amount={formatMoney(p.remaining)}
      amountSub={p.paid > 0 ? `de ${formatMoney(p.amount)}` : undefined}
      action={
        quickPay && p.awaitingApproval && role === "owner" ? (
          <Button type="button" variant="outline" className="w-full" onClick={() => confirm.approve(p)}>
            Aprobar {formatMoney(p.amount)}
          </Button>
        ) : quickPay && canWrite && !p.awaitingApproval ? (
          <Button type="button" variant="outline" className="w-full" onClick={() => open({ kind: "ya-pague", payableId: p.id })}>
            Ya pagué
          </Button>
        ) : undefined
      }
    />
  );
}
