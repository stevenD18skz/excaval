"use client";

import { Button } from "@/components/ui/button";
import { ActionBar, FormBody, FormHeader } from "@/components/features/forms/form-kit";
import { DetailFigure, FactList } from "@/components/shared/detail";
import { payableStatus } from "@/components/features/expenses/payable-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { useExcavalData } from "@/lib/excaval/data-context";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { dueLabel, today } from "@/lib/excaval/dates";
import { formatMoney } from "@/lib/excaval/money";
import { EXPENSE_CAT_META, FREQUENCY_LABEL } from "@/lib/excaval/types";
import { usePanel } from "./panel-context";
import { UploadSupportButton, ViewSupportButton } from "./support-buttons";
import { useConfirmPayments } from "./use-confirm";

/** Ficha de algo por pagar: todo lo que se puede hacer con la cuenta, en un solo lugar (D-044). */
export function CuentaPanel({ payableId }: { payableId: string }) {
  const p = useExcavalData((d) => d.payables.find((x) => x.id === payableId));
  const role = useExcavalData((d) => d.me.role);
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
  const paidPct = p.paid > 0 ? Math.min(100, Math.round((p.paid / p.amount) * 100)) : 0;
  const puedeAprobar = p.awaitingApproval && role === "owner";

  return (
    <>
      <FormHeader title={p.partyName || p.concept} subtitle={EXPENSE_CAT_META[p.cat].label} />
      <FormBody>
        <DetailFigure
          label="Falta por pagar"
          value={formatMoney(p.remaining)}
          badge={<StatusBadge tone={status.tone}>{status.label}</StatusBadge>}
          progress={
            paidPct > 0
              ? { pct: paidPct, text: `Pagaste ${formatMoney(p.paid)} de ${formatMoney(p.amount)}`, tone: "out" }
              : undefined
          }
        />
        <FactList
          items={[
            { label: "Vence", value: dueLabel(p.dueOn, hoy).replace(/^Vence (el )?/, ""), tone: p.dueOn < hoy ? "danger" : undefined },
            { label: "Concepto", value: p.concept },
            { label: "Máquina", value: p.machineCode !== "—" ? p.machineCode : null },
            { label: "Factura del proveedor", value: p.reference },
            { label: "Se repite", value: p.frequency ? FREQUENCY_LABEL[p.frequency] : null },
            { label: "Anotado por", value: p.createdBy },
            { label: "Aprobado por", value: p.approvedBy },
          ]}
        />
        <div className="flex flex-wrap gap-2">
          {p.photo ? <ViewSupportButton obligationId={p.id} /> : <UploadSupportButton obligationId={p.id} label="Subir foto de la cuenta" />}
          {p.recurrenceId && role === "owner" && !p.awaitingApproval ? (
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                open({
                  kind: "confirmar",
                  title: "¿No repetir más este pago?",
                  text: `"${p.concept}" dejará de crearse solo. Las cuotas que ya están anotadas siguen pendientes.`,
                  confirmLabel: "No repetir más",
                  onConfirm: () => actions.stopRecurrence(p.recurrenceId!, p.concept),
                })
              }
            >
              No repetir más
            </Button>
          ) : null}
        </div>
      </FormBody>
      {!actions.canWrite ? null : (
        <ActionBar>
          {puedeAprobar ? (
            <>
              <Button type="button" size="lg" onClick={() => confirm.approve(p)}>
                Aprobar {formatMoney(p.amount)}
              </Button>
              <Button type="button" variant="outline" onClick={() => open({ kind: "rechazar", payableId: p.id })}>
                No aprobar
              </Button>
            </>
          ) : p.awaitingApproval ? (
            <p className="text-body text-text-2">Podrás marcarla como pagada cuando un socio la apruebe.</p>
          ) : (
            <Button type="button" size="lg" onClick={() => open({ kind: "ya-pague", payableId: p.id })}>
              Ya pagué
            </Button>
          )}
        </ActionBar>
      )}
    </>
  );
}
