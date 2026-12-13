"use client";

import { useMemo } from "react";
import { showActionToast, showErrorToast } from "@/components/layout/action-toast";
import {
  addAbono,
  approveObligation,
  addMachineDocument,
  recordMeterReading,
  removeMachineDocument,
  reportIncident,
  resolveIncident,
  closeMonth,
  reopenMonth,
  attachSupport,
  createExpense,
  createInvoice,
  createParty,
  createPayable,
  createQuote,
  payPayable,
  payPayroll,
  payPayrollAll,
  recordInvoicePayment,
  rejectObligation,
  reviewSettlement,
  setMachinePhoto,
  setMachineStatus,
  settleInvoiceInFull,
  startMaintenance,
  stopRecurrence,
  undoExpense,
  undoPayment,
  updatePartyContact,
  voidPayment,
  type NewExpenseInput,
  type NewInvoiceInput,
  type NewMaintenanceInput,
  type NewPartyInput,
  type NewPayableInput,
  type NewQuoteInput,
  type PaymentDetails,
  type UploadedSupport,
} from "./actions";
import { canWrite, ROLE_LABEL } from "./data";
import { useExcavalData } from "./data-context";
import { payrollPeriodLabel, type PayrollPeriod } from "./dates";
import { formatMoney } from "./money";
import { formatShortDate } from "./dates";
import { FREQUENCY_LABEL, type MachineStatus, type Payable, type ReviewItem } from "./types";
import { newRequestId, perform } from "./use-actions";

export type {
  NewExpenseInput,
  NewInvoiceInput,
  NewMaintenanceInput,
  NewPartyInput,
  NewPayableInput,
  NewQuoteInput,
  PaymentDetails,
  UploadedSupport,
};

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

function undoExpenseNow(expenseId: string, toastId: string | number, what = "el gasto") {
  void perform({
    key: `deshacer:${expenseId}`,
    call: () => undoExpense(expenseId),
    onSuccess: (_, id) => showActionToast(`Listo: se deshizo ${what}.`, undefined, id),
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
        if (denied()) return Promise.resolve(false);
        const requestId = newRequestId();
        return perform({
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
        if (denied()) return Promise.resolve(false);
        const requestId = newRequestId();
        return perform({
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
        if (denied()) return Promise.resolve(false);
        const requestId = newRequestId();
        return perform({
          key: "gasto",
          call: () => createExpense(input, requestId),
          onSuccess: ({ expenseId, amount }, id) => {
            onDone?.();
            const hasPhoto = Boolean(input.support) || input.photo;
            showActionToast(
              me.role === "secretary"
                ? `Gasto de ${formatMoney(amount)} guardado. Quedó por revisar por un socio.`
                : `Gasto de ${formatMoney(amount)} guardado${hasPhoto ? "" : " sin soporte"}.`,
              (t) => undoExpenseNow(expenseId, t),
              id
            );
          },
        });
      },

      payPayroll(workerId: string, period: PayrollPeriod) {
        if (denied()) return Promise.resolve(false);
        const requestId = newRequestId();
        const entry = payroll.find((p) => p.id === workerId);
        return perform({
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

      setMachineStatus(
        code: string,
        status: MachineStatus,
        label: string,
        work?: { clientId: string; clientName: string; location: string },
        onDone?: () => void
      ) {
        if (denied()) return Promise.resolve(false);
        return perform({
          key: `estado:${code}`,
          call: () =>
            setMachineStatus(code, status, work ? { clientId: work.clientId, location: work.location } : undefined),
          onSuccess: (_, id) => {
            onDone?.();
            showActionToast(
              work ? `${code} quedó trabajando con ${work.clientName}.` : `${code} ahora está: ${label}.`,
              undefined,
              id
            );
          },
        });
      },

      setMachinePhoto(code: string, photoKey: string) {
        if (denied()) return Promise.resolve(false);
        return perform({
          key: `foto:${code}`,
          call: () => setMachinePhoto(code, photoKey),
          onSuccess: (_, id) => showActionToast(`Foto de ${code} actualizada.`, undefined, id),
        });
      },

      startMaintenance(input: NewMaintenanceInput, onDone?: () => void) {
        if (denied()) return Promise.resolve(false);
        const requestId = newRequestId();
        return perform({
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
        if (denied()) return Promise.resolve(false);
        return perform({
          key: `cotizacion:${input.machineCode}`,
          call: () => createQuote(input),
          onSuccess: (_, id) => showActionToast(message, undefined, id),
        });
      },

      // ── Fase 3 ──────────────────────────────────────────────────────────

      /** "Me pagaron": abono o pago completo con fecha, medio y comprobante. */
      recordInvoicePayment(
        invoiceId: string,
        clientName: string,
        remaining: number,
        amount: number,
        details: PaymentDetails,
        onDone?: () => void
      ) {
        if (denied()) return Promise.resolve(false);
        const requestId = newRequestId();
        return perform({
          key: `cobro:${invoiceId}`,
          call: () => recordInvoicePayment(invoiceId, amount, details, requestId),
          onSuccess: ({ paymentId }, id) => {
            onDone?.();
            showActionToast(
              amount >= remaining
                ? `Listo: ${clientName} pagó ${formatMoney(amount)}. La factura quedó al día.`
                : `Abono de ${formatMoney(amount)} anotado. A ${clientName} le faltan ${formatMoney(remaining - amount)}.`,
              (t) => undoPaymentNow(paymentId, t),
              id
            );
          },
        });
      },

      createInvoice(input: NewInvoiceInput, clientName: string, onDone?: () => void) {
        if (denied()) return Promise.resolve(false);
        const requestId = newRequestId();
        return perform({
          key: "factura",
          call: () => createInvoice(input, requestId),
          onSuccess: ({ invoiceId }, id) => {
            onDone?.();
            showActionToast(
              `Factura por ${formatMoney(input.amount)} guardada para ${clientName}.`,
              (t) => undoExpenseNow(invoiceId, t, "la factura"),
              id
            );
          },
        });
      },

      createPayable(input: NewPayableInput, onDone?: () => void) {
        if (denied()) return Promise.resolve(false);
        const requestId = newRequestId();
        return perform({
          key: "por-pagar",
          call: () => createPayable(input, requestId),
          onSuccess: (_, id) => {
            onDone?.();
            showActionToast(
              me.role === "secretary"
                ? `Pago de ${formatMoney(input.amount)} enviado. Un socio debe aprobarlo antes de pagarlo.`
                : input.frequency
                  ? `Pago de ${formatMoney(input.amount)} anotado. Se repetirá ${FREQUENCY_LABEL[input.frequency].toLowerCase()}.`
                  : `Pago de ${formatMoney(input.amount)} anotado para el ${formatShortDate(input.dueOn)}.`,
              undefined,
              id
            );
          },
        });
      },

      /** "Ya pagué": total o parcial, con comprobante. */
      payPayable(payable: Payable, amount: number, details: PaymentDetails, onDone?: () => void) {
        if (denied()) return Promise.resolve(false);
        const requestId = newRequestId();
        return perform({
          key: `pagar-cuenta:${payable.id}`,
          call: () => payPayable(payable.id, amount, details, requestId),
          onSuccess: ({ paymentId }, id) => {
            onDone?.();
            const left = payable.remaining - amount;
            showActionToast(
              me.role === "secretary"
                ? `Pago de ${formatMoney(amount)} registrado. Quedó por revisar por un socio.`
                : left > 0
                  ? `Pago parcial de ${formatMoney(amount)} registrado. Faltan ${formatMoney(left)}.`
                  : `Pago de ${formatMoney(amount)} registrado. Cuenta al día.`,
              (t) => undoPaymentNow(paymentId, t),
              id
            );
          },
        });
      },

      approve(payable: Payable) {
        if (denied()) return Promise.resolve(false);
        return perform({
          key: `aprobar:${payable.id}`,
          call: () => approveObligation(payable.id),
          onSuccess: (_, id) =>
            showActionToast(`Pago de ${formatMoney(payable.amount)} aprobado. Ya se puede pagar.`, undefined, id),
        });
      },

      reject(payable: Payable, reason: string, onDone?: () => void) {
        if (denied()) return Promise.resolve(false);
        return perform({
          key: `rechazar:${payable.id}`,
          call: () => rejectObligation(payable.id, reason),
          onSuccess: (_, id) => {
            onDone?.();
            showActionToast(`No se aprobó. ${payable.createdBy} verá el motivo.`, undefined, id);
          },
        });
      },

      review(item: ReviewItem) {
        if (denied()) return Promise.resolve(false);
        return perform({
          key: `revisar:${item.settlementId}`,
          call: () => reviewSettlement(item.settlementId),
          onSuccess: (_, id) =>
            showActionToast(`Pago de ${formatMoney(item.amount)} marcado como revisado.`, undefined, id),
        });
      },

      voidPayment(settlementId: string, amount: number, reason: string, onDone?: () => void) {
        if (denied()) return Promise.resolve(false);
        return perform({
          key: `anular:${settlementId}`,
          call: () => voidPayment(settlementId, reason),
          onSuccess: (_, id) => {
            onDone?.();
            showActionToast(`Pago de ${formatMoney(amount)} anulado.`, undefined, id);
          },
        });
      },

      stopRecurrence(recurrenceId: string, concept: string) {
        if (denied()) return Promise.resolve(false);
        return perform({
          key: `detener:${recurrenceId}`,
          call: () => stopRecurrence(recurrenceId),
          onSuccess: (_, id) =>
            showActionToast(`"${concept}" ya no se repetirá. Las cuotas ya creadas siguen ahí.`, undefined, id),
        });
      },

      payPayrollAll(period: PayrollPeriod, missing: number, total: number, onDone?: () => void) {
        if (denied()) return Promise.resolve(false);
        const requestId = newRequestId();
        return perform({
          key: `nomina-todos:${period}`,
          call: () => payPayrollAll(period, requestId),
          onSuccess: ({ count }, id) => {
            onDone?.();
            showActionToast(
              count === 0
                ? "Esa quincena ya estaba pagada a todos."
                : count === missing
                  ? `Quincena pagada a ${count} operario${count === 1 ? "" : "s"}: ${formatMoney(total)}.`
                  : `Quincena pagada a ${count} operario${count === 1 ? "" : "s"}.`,
              undefined,
              id
            );
          },
        });
      },

      createParty(input: NewPartyInput, onCreated?: (party: { id: string; name: string }) => void) {
        if (denied()) return Promise.resolve(false);
        const noun = { client: "Cliente", supplier: "Proveedor", worker: "Operario" }[input.kind];
        return perform({
          key: `persona:${input.kind}`,
          call: () => createParty(input),
          onSuccess: (party, id) => {
            onCreated?.(party);
            showActionToast(
              input.kind === "worker" ? `Operario ${party.name} agregado a nómina.` : `${noun} ${party.name} guardado.`,
              undefined,
              id
            );
          },
        });
      },

      updateContact(partyId: string, name: string, phone: string, contact: string, onDone?: () => void) {
        if (denied()) return Promise.resolve(false);
        return perform({
          key: `contacto:${partyId}`,
          call: () => updatePartyContact(partyId, name, phone, contact),
          onSuccess: (_, id) => {
            onDone?.();
            showActionToast(`Datos de ${name} guardados.`, undefined, id);
          },
        });
      },

      closeMonth(month: string, label: string, onDone?: () => void) {
        if (denied()) return Promise.resolve(false);
        return perform({
          key: `cerrar:${month}`,
          call: () => closeMonth(month),
          onSuccess: (_, id) => {
            onDone?.();
            showActionToast(`${label} quedó cerrado.`, undefined, id);
          },
        });
      },

      reopenMonth(month: string, label: string, reason: string, onDone?: () => void) {
        if (denied()) return Promise.resolve(false);
        return perform({
          key: `reabrir:${month}`,
          call: () => reopenMonth(month, reason),
          onSuccess: (_, id) => {
            onDone?.();
            showActionToast(`${label} se volvió a abrir. Recuerda cerrarlo al terminar.`, undefined, id);
          },
        });
      },

      recordReading(code: string, reading: number, unit: string, delta: number | null, date?: string, onDone?: () => void) {
        if (denied()) return Promise.resolve(false);
        return perform({
          key: `horometro:${code}`,
          call: () => recordMeterReading(code, reading, date),
          onSuccess: (_, id) => {
            onDone?.();
            const fmt = reading.toLocaleString("es-CO", { maximumFractionDigits: 1 });
            showActionToast(
              `Lectura guardada: ${fmt} ${unit}${delta !== null ? ` (+ ${delta.toLocaleString("es-CO", { maximumFractionDigits: 1 })} ${unit})` : ""}.`,
              undefined,
              id
            );
          },
        });
      },

      addDocument(input: Parameters<typeof addMachineDocument>[0], renewal: boolean, onDone?: () => void) {
        if (denied()) return Promise.resolve(false);
        return perform({
          key: `documento:${input.machineCode}:${input.kind}`,
          call: () => addMachineDocument(input),
          onSuccess: (_, id) => {
            onDone?.();
            showActionToast(renewal ? "Renovación guardada." : "Documento guardado.", undefined, id);
          },
        });
      },

      removeDocument(documentId: string) {
        if (denied()) return Promise.resolve(false);
        return perform({
          key: `quitar-doc:${documentId}`,
          call: () => removeMachineDocument(documentId),
          onSuccess: (_, id) => showActionToast("Documento quitado de la lista. Queda en el historial.", undefined, id),
        });
      },

      reportIncident(input: Parameters<typeof reportIncident>[0], onDone?: () => void) {
        if (denied()) return Promise.resolve(false);
        return perform({
          key: `novedad:${input.machineCode}`,
          call: () => reportIncident(input),
          onSuccess: (_, id) => {
            onDone?.();
            showActionToast("Novedad registrada.", undefined, id);
          },
        });
      },

      resolveIncident(incidentId: string, note: string, onDone?: () => void) {
        if (denied()) return Promise.resolve(false);
        return perform({
          key: `atender:${incidentId}`,
          call: () => resolveIncident(incidentId, note),
          onSuccess: (_, id) => {
            onDone?.();
            showActionToast("Novedad marcada como atendida.", undefined, id);
          },
        });
      },

      attachSupport(obligationId: string, support: UploadedSupport) {
        if (denied()) return Promise.resolve(false);
        return perform({
          key: `soporte:${obligationId}`,
          call: () => attachSupport(obligationId, support),
          onSuccess: (_, id) => showActionToast("Foto del soporte guardada.", undefined, id),
        });
      },
    };
  }, [me.role, invoices, payroll]);
}
