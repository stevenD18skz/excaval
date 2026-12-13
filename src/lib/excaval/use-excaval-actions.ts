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

/** Deshacer usa el mismo aviso: "Deshaciendo…" y luego "Listo". */
function undoPaymentNow(paymentId: string, toastId: string | number) {
  void perform({
    key: `deshacer:${paymentId}`,
    call: () => undoPayment(paymentId),
    onSuccess: (_, id) => showActionToast("Listo: se deshizo el pago.", undefined, id),
    saving: "Deshaciendo…",
    toastId: String(toastId),
  });
}

function undoExpenseNow(expenseId: string, toastId: string | number) {
  void perform({
    key: `deshacer:${expenseId}`,
    call: () => undoExpense(expenseId),
    onSuccess: (_, id) => showActionToast("Listo: se deshizo el gasto.", undefined, id),
    saving: "Deshaciendo…",
    toastId: String(toastId),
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
          onSuccess: ({ paymentId, amount }, id) => {
            showActionToast(
              `Pago de ${formatMoney(amount)} anotado. La factura ${reference(invoiceId)} quedó pagada.`,
              (t) => undoPaymentNow(paymentId, t),
              id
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
          onSuccess: ({ paymentId }, id) =>
            showActionToast(
              `Abono de ${formatMoney(amount)} anotado. Saldo actualizado.`,
              (t) => undoPaymentNow(paymentId, t),
              id
            ),
        });
      },

      addExpense(input: NewExpenseInput, onDone?: () => void) {
        if (denied()) return;
        const requestId = newRequestId();
        void perform({
          key: "gasto",
          call: () => createExpense(input, requestId),
          onSuccess: ({ expenseId, amount }, id) => {
            onDone?.();
            showActionToast(
              `Gasto anotado: ${EXPENSE_CAT_META[input.cat].label}, ${formatMoney(amount)}.`,
              (t) => undoExpenseNow(expenseId, t),
              id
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
          onSuccess: ({ expenseId }, id) =>
            showActionToast(
              `Sueldo de ${entry?.name ?? "operario"} (${payrollPeriodLabel(period)}) pagado: ${formatMoney(entry?.amount ?? 0)}.`,
              (t) => undoExpenseNow(expenseId, t),
              id
            ),
        });
      },

      setMachineStatus(code: string, status: MachineStatus, label: string) {
        if (denied()) return;
        void perform({
          key: `estado:${code}`,
          call: () => setMachineStatus(code, status),
          onSuccess: (_, id) => showActionToast(`${code} ahora está: ${label}.`, undefined, id),
        });
      },

      setMachinePhoto(code: string, photoKey: string) {
        if (denied()) return;
        void perform({
          key: `foto:${code}`,
          call: () => setMachinePhoto(code, photoKey),
          onSuccess: (_, id) => showActionToast(`Foto de ${code} actualizada.`, undefined, id),
        });
      },

      startMaintenance(input: NewMaintenanceInput, onDone?: () => void) {
        if (denied()) return;
        const requestId = newRequestId();
        void perform({
          key: `taller:${input.machineCode}`,
          call: () => startMaintenance(input, requestId),
          onSuccess: (_, id) => {
            onDone?.();
            showActionToast(
              `${input.machineCode} quedó en el taller, ${input.estimatedDays} días estimados.` +
                (input.cost > 0 ? ` El costo (${formatMoney(input.cost)}) quedó en Salidas.` : ""),
              undefined,
              id
            );
          },
        });
      },

      addQuote(input: NewQuoteInput, message = "Cotización guardada en el historial.") {
        if (denied()) return;
        void perform({
          key: `cotizacion:${input.machineCode}`,
          call: () => createQuote(input),
          onSuccess: (_, id) => showActionToast(message, undefined, id),
        });
      },
    };
  }, [me.role, invoices, payroll]);
}
