"use client";

import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { useExcavalData } from "@/lib/excaval/data-context";
import { payrollPeriodLabel, type PayrollPeriod } from "@/lib/excaval/dates";
import { formatMoney } from "@/lib/excaval/money";
import { FREQUENCY_LABEL, type InvoiceView, type Payable, type PayrollEntry } from "@/lib/excaval/types";
import { usePanel } from "./panel-context";

/** Pagos de un toque, con el monto a la vista y "Cancelar" (agy Fase 3, revisión). */
export function useConfirmPayments() {
  const { open } = usePanel();
  const actions = useExcavalActions();
  const clients = useExcavalData((d) => d.clients);

  return {
    /** Aprobar no se puede deshacer, y si el pago se repite aprueba toda la serie: se confirma con el monto. */
    approve(payable: Payable) {
      if (!payable.frequency) {
        open({
          kind: "confirmar",
          title: "¿Aprobar este pago?",
          text: `${payable.partyName || payable.concept}: ${formatMoney(payable.amount)}, lo anotó ${payable.createdBy}.${payable.photo ? "" : " No tiene foto del recibo."} La plata no sale todavía: queda listo para pagar.`,
          confirmLabel: `Aprobar ${formatMoney(payable.amount)}`,
          onConfirm: () => actions.approve(payable),
        });
        return;
      }
      const cada = FREQUENCY_LABEL[payable.frequency].toLowerCase();
      open({
        kind: "confirmar",
        title: "¿Aprobar este pago y los que siguen?",
        text: `${payable.partyName || payable.concept}: ${formatMoney(payable.amount)} ${cada}. Quedan aprobadas esta cuota y todas las próximas, hasta que lo detengas.`,
        confirmLabel: `Aprobar ${formatMoney(payable.amount)} ${cada}`,
        onConfirm: () => actions.approve(payable),
      });
    },
    stopRepeating(payable: Payable) {
      open({
        kind: "confirmar",
        title: "¿No repetir más este pago?",
        text: `"${payable.concept}" dejará de crearse solo. Las cuotas que ya están anotadas siguen pendientes.`,
        confirmLabel: "No repetir más",
        onConfirm: () => actions.stopRecurrence(payable.recurrenceId!, payable.concept),
      });
    },
    paidInFull(invoice: InvoiceView, onDone?: () => void) {
      const client = clients.find((c) => c.id === invoice.clientId)?.name ?? "El cliente";
      open({
        kind: "confirmar",
        title: `¿${client} ya pagó todo?`,
        text: `Se anotará un pago de ${formatMoney(invoice.remaining)} por la factura ${invoice.reference}.`,
        confirmLabel: `Registrar pago de ${formatMoney(invoice.remaining)}`,
        onConfirm: () => actions.markInvoicePaid(invoice.id, onDone),
      });
    },
    payrollAll(missing: PayrollEntry[], period: PayrollPeriod) {
      const total = missing.reduce((a, p) => a + p.amount, 0);
      open({
        kind: "confirmar",
        title: `¿Pagar la quincena a ${missing.length} operarios?`,
        text: `${payrollPeriodLabel(period)}. Se paga a: ${missing.map((p) => p.name).join(", ")}.`,
        confirmLabel: `Pagar ${formatMoney(total)}`,
        onConfirm: () => actions.payPayrollAll(period, missing.length, total),
      });
    },
    payroll(entry: PayrollEntry, period: PayrollPeriod) {
      open({
        kind: "confirmar",
        title: `¿Pagar el sueldo de ${entry.name}?`,
        text: `${payrollPeriodLabel(period)}: ${formatMoney(entry.amount)}. Queda anotado en Pagos.`,
        confirmLabel: `Pagar ${formatMoney(entry.amount)} a ${entry.name.split(" ")[0]}`,
        onConfirm: () => actions.payPayroll(entry.id, period),
      });
    },
  };
}
