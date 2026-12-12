"use client";

import { useMemo } from "react";
import { showActionToast, showErrorToast } from "@/components/layout/action-toast";
import {
  addAbono,
  createExpense,
  createQuote,
  payPayroll,
  setMachinePhoto,
  setMachineStatus,
  settleInvoiceInFull,
  startMaintenance,
  undoExpense,
  undoPayment,
  type NewExpenseInput,
  type NewMaintenanceInput,
  type NewQuoteInput,
} from "./actions";
import { canWrite, ROLE_LABEL } from "./data";
import { useExcavalData } from "./data-context";
import { payrollPeriodLabel, type PayrollPeriod } from "./dates";
import { formatMoney } from "./money";
import { EXPENSE_CAT_META, type MachineStatus } from "./types";
import { newRequestId, perform } from "./use-actions";

export type { NewExpenseInput, NewMaintenanceInput, NewQuoteInput };

function undoPaymentNow(paymentId: string) {
  void perform({
    key: `deshacer:${paymentId}`,
    call: () => undoPayment(paymentId),
    onSuccess: () => showActionToast("Listo: se deshizo el pago."),
    saving: "Deshaciendo…",
  });
}

function undoExpenseNow(expenseId: string) {
  void perform({
    key: `deshacer:${expenseId}`,
    call: () => undoExpense(expenseId),
    onSuccess: () => showActionToast("Listo: se deshizo el gasto."),
    saving: "Deshaciendo…",
  });
}

/**
 * Todas las escrituras del panel, listas para usar desde una pantalla. Cada una
 * muestra "Guardando…", el resultado con "Deshacer" cuando aplica, o el error con
 * "Reintentar". El contador solo consulta: si intenta escribir, se le explica.
 */
export function useExcavalActions() {
  const me = useExcavalData((d) => d.me);
  const invoices = useExcavalData((d) => d.invoices);
  const payroll = useExcavalData((d) => d.payroll);

  return useMemo(() => {
    const allowed = canWrite(me.role);
    function denied(): boolean {
      if (allowed) return false;
      showErrorToast(`rol-${Date.now()}`, `Tu usuario (${ROLE_LABEL[me.role]}) solo puede consultar.`);
      return true;
    }
    const reference = (id: string) => invoices.find((i) => i.id === id)?.reference ?? "";

    return {
      canWrite: allowed,

      /** "Ya pagó todo". */
      markInvoicePaid(invoiceId: string, onDone?: () => void) {
        if (denied()) return;
        const requestId = newRequestId();
        void perform({
          key: `pagar:${invoiceId}`,
          call: () => settleInvoiceInFull(invoiceId, requestId),
          onSuccess: ({ paymentId, amount }) => {
            showActionToast(
              `Pago de ${formatMoney(amount)} anotado. La factura ${reference(invoiceId)} quedó pagada.`,
              () => undoPaymentNow(paymentId)
            );
            onDone?.();
          },
        });
      },

      addAbono(invoiceId: string, amount: number, note?: string) {
        if (denied()) return;
        const requestId = newRequestId();
        void perform({
          key: `abono:${invoiceId}`,
          call: () => addAbono(invoiceId, amount, note, requestId),
          onSuccess: ({ paymentId }) =>
            showActionToast(`Abono de ${formatMoney(amount)} anotado. Saldo actualizado.`, () =>
              undoPaymentNow(paymentId)
            ),
        });
      },

      addExpense(input: NewExpenseInput, onDone?: () => void) {
        if (denied()) return;
        const requestId = newRequestId();
        void perform({
          key: "gasto",
          call: () => createExpense(input, requestId),
          onSuccess: ({ expenseId, amount }) => {
            onDone?.();
            showActionToast(
              `Gasto anotado: ${EXPENSE_CAT_META[input.cat].label}, ${formatMoney(amount)}.`,
              () => undoExpenseNow(expenseId)
            );
          },
        });
      },

      payPayroll(workerId: string, period: PayrollPeriod) {
        if (denied()) return;
        const requestId = newRequestId();
        const entry = payroll.find((p) => p.id === workerId);
        void perform({
          key: `nomina:${workerId}:${period}`,
          call: () => payPayroll(workerId, period, requestId),
          onSuccess: ({ expenseId }) =>
            showActionToast(
              `Sueldo de ${entry?.name ?? "operario"} (${payrollPeriodLabel(period)}) pagado: ${formatMoney(entry?.amount ?? 0)}.`,
              () => undoExpenseNow(expenseId)
            ),
        });
      },

      setMachineStatus(code: string, status: MachineStatus, label: string) {
        if (denied()) return;
        void perform({
          key: `estado:${code}`,
          call: () => setMachineStatus(code, status),
          onSuccess: () => showActionToast(`${code} ahora está: ${label}.`),
        });
      },

      setMachinePhoto(code: string, photoKey: string) {
        if (denied()) return;
        void perform({
          key: `foto:${code}`,
          call: () => setMachinePhoto(code, photoKey),
          onSuccess: () => showActionToast(`Foto de ${code} actualizada.`),
        });
      },

      startMaintenance(input: NewMaintenanceInput, onDone?: () => void) {
        if (denied()) return;
        const requestId = newRequestId();
        void perform({
          key: `taller:${input.machineCode}`,
          call: () => startMaintenance(input, requestId),
          onSuccess: () => {
            onDone?.();
            showActionToast(
              `${input.machineCode} quedó en el taller, ${input.estimatedDays} días estimados.` +
                (input.cost > 0 ? ` El costo (${formatMoney(input.cost)}) quedó en Salidas.` : "")
            );
          },
        });
      },

      addQuote(input: NewQuoteInput, message = "Cotización guardada en el historial.") {
        if (denied()) return;
        void perform({
          key: `cotizacion:${input.machineCode}`,
          call: () => createQuote(input),
          onSuccess: () => showActionToast(message),
        });
      },
    };
  }, [me.role, invoices, payroll]);
}
