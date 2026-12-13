"use client";

import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { useExcavalData } from "@/lib/excaval/data-context";
import { payrollPeriodLabel, type PayrollPeriod } from "@/lib/excaval/dates";
import { formatMoney } from "@/lib/excaval/money";
import type { InvoiceView, PayrollEntry } from "@/lib/excaval/types";
import { usePanel } from "./panel-context";

/** Pagos de un toque, con el monto a la vista y "Cancelar" (agy Fase 3, revisión). */
export function useConfirmPayments() {
  const { open } = usePanel();
  const actions = useExcavalActions();
  const clients = useExcavalData((d) => d.clients);

  return {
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
