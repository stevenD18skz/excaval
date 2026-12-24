"use client";

import { Check, FileText, Repeat, UserCheck, UserRound, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ActionBar, FormBody, FormHeader } from "@/components/features/forms/form-kit";
import { MachineTile } from "@/components/features/machines/machine-tile";
import { ExcavalIcon } from "@/components/icons/excaval-icon";
import { CategoryIcon } from "@/components/shared/category-icon";
import { DetailColumn, DetailColumns, DetailFigure, FactTiles } from "@/components/shared/detail";
import { DueTimeline } from "@/components/shared/due-timeline";
import { payableStatus } from "@/components/features/expenses/payable-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { useExcavalData } from "@/lib/excaval/data-context";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { today } from "@/lib/excaval/dates";
import { formatMoney, paidPercent } from "@/lib/excaval/money";
import { EXPENSE_CAT_META, FREQUENCY_LABEL } from "@/lib/excaval/types";
import { usePanel } from "./panel-context";
import { ParecidoNotice } from "./parecido-notice";
import { SupportPreview } from "./support-preview";
import { useConfirmPayments } from "./use-confirm";

/** Ficha de algo por pagar: todo lo que se puede hacer con la cuenta, en un solo lugar (D-044). */
export function CuentaPanel({ payableId }: { payableId: string }) {
  const p = useExcavalData((d) => d.payables.find((x) => x.id === payableId));
  const role = useExcavalData((d) => d.me.role);
  const abonos = useExcavalData((d) => d.expenses.filter((e) => e.obligationId === payableId).map((e) => e.date));
  const actions = useExcavalActions();
  const confirm = useConfirmPayments();
  const { open } = usePanel();
  const hoy = today();

  if (!p) {
    return (
      <>
        <FormHeader title="Cuenta por pagar" />
        <FormBody>
          <p className="text-body text-ink">Esta cuenta ya no está pendiente: se pagó por completo o no se aprobó.</p>
        </FormBody>
      </>
    );
  }

  const status = payableStatus(p, hoy);
  const paidPct = paidPercent(p.paid, p.amount);
  const puedeAprobar = p.awaitingApproval && role === "owner";

  return (
    <>
      <FormHeader leading={<CategoryIcon kind={p.cat} size="lg" />} title={p.partyName || p.concept} subtitle={EXPENSE_CAT_META[p.cat].label} />
      <FormBody>
        <ParecidoNotice payable={p} />
        <DetailColumns>
          <DetailColumn>
            <DetailFigure
              label="Falta por pagar"
              value={formatMoney(p.remaining)}
              badge={<StatusBadge tone={status.tone}>{status.label}</StatusBadge>}
              progress={
                paidPct > 0
                  ? { pct: paidPct, text: `Pagaste ${formatMoney(p.paid)} de ${formatMoney(p.amount)}`, tone: "out" }
                  : undefined
              }
            >
              <DueTimeline start={p.issuedOn} startLabel="Cuenta" due={p.dueOn} hoy={hoy} abonos={abonos} />
            </DetailFigure>
            <FactTiles
              items={[
                { icon: <ExcavalIcon name="otro" />, label: "Concepto", value: p.partyName ? p.concept : null, wide: true },
                { icon: <Repeat aria-hidden />, label: "Se repite", value: p.frequency ? FREQUENCY_LABEL[p.frequency] : null },
                { icon: <FileText aria-hidden />, label: "Factura del proveedor", value: p.reference },
                { icon: <UserRound aria-hidden />, label: "Anotado por", value: p.createdBy },
                { icon: <UserCheck aria-hidden />, label: "Aprobado por", value: p.approvedBy },
              ]}
            />
          </DetailColumn>
          <DetailColumn>
            {p.machineCode !== "—" ? <MachineTile code={p.machineCode} /> : null}
            <SupportPreview obligationId={p.id} noun="la cuenta" optional />
            {p.recurrenceId && role === "owner" && !p.awaitingApproval ? (
              <Button type="button" variant="outline" onClick={() => confirm.stopRepeating(p)}>
                <X aria-hidden /> No repetir más
              </Button>
            ) : null}
          </DetailColumn>
        </DetailColumns>
      </FormBody>
      {!actions.canWrite ? null : (
        <ActionBar>
          {puedeAprobar ? (
            <>
              <Button type="button" size="lg" onClick={() => confirm.approve(p)}>
                <Check aria-hidden /> Aprobar {formatMoney(p.amount)}
              </Button>
              <Button type="button" size="lg" variant="outline" onClick={() => open({ kind: "rechazar", payableId: p.id })}>
                No aprobar
              </Button>
            </>
          ) : p.awaitingApproval ? (
            <p className="text-body text-text-2">Podrás marcarla como pagada cuando un socio la apruebe.</p>
          ) : (
            <Button type="button" size="lg" onClick={() => open({ kind: "ya-pague", payableId: p.id })}>
              <Check aria-hidden /> Ya pagué {formatMoney(p.remaining)}
            </Button>
          )}
        </ActionBar>
      )}
    </>
  );
}
