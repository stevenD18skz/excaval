import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import {
  clients as seedClients,
  expenses as seedExpenses,
  invoices as seedInvoices,
  machines as seedMachines,
  maintenanceRecords as seedMaintenanceRecords,
  payments as seedPayments,
  payroll as seedPayroll,
  quotes as seedQuotes,
} from "./seed-data";
import { invoicePaidAmount } from "./aggregates";
import { payrollPeriodLabel, today, type PayrollPeriod } from "./dates";
import type {
  Expense,
  ExpenseCat,
  Invoice,
  Machine,
  MachineStatus,
  MaintenanceRecord,
  Payment,
  Quote,
} from "./types";

/**
 * Versión del formato guardado en sessionStorage. Súbela cada vez que cambien
 * los tipos persistidos: lo guardado con una versión anterior se descarta y la
 * demo vuelve a los datos de ejemplo, en vez de romperse (D-020).
 */
const STORE_VERSION = 2;

/** Id único aunque se borren registros o se use la demo en dos pestañas. */
function newId(prefix: string): string {
  const random =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().replace(/-/g, "")
      : Math.random().toString(36).slice(2) + Date.now().toString(36);
  return `${prefix}-${random.slice(0, 8).toUpperCase()}`;
}

function isValidAmount(amount: number): boolean {
  return Number.isSafeInteger(amount) && amount > 0;
}

export interface NewExpenseInput {
  cat: ExpenseCat;
  desc: string;
  amount: number;
  machine: string;
  photo: boolean;
}

export interface NewMaintenanceInput {
  machineCode: string;
  reason: string;
  estimatedDays: number;
  cost: number;
  hasInvoice: boolean;
}

export interface NewQuoteInput {
  machineCode: string;
  clientName: string;
  hours: number;
  ratePerHour: number;
}

interface ExcavalData {
  invoices: Invoice[];
  expenses: Expense[];
  machines: Machine[];
  clients: typeof seedClients;
  payments: Payment[];
  maintenanceRecords: MaintenanceRecord[];
  quotes: Quote[];
  /** Factura → id del pago creado por "Ya pagó todo", para poder deshacerlo. */
  undoStack: Record<string, string>;
}

interface ExcavalState extends ExcavalData {
  /** Registra un pago por todo el saldo pendiente. Devuelve el pago, o null si no había saldo. */
  markInvoicePaid: (id: string) => Payment | null;
  undoInvoicePaid: (id: string) => void;
  /** Registra un abono. Devuelve null si el monto no es válido o supera el saldo. */
  addAbono: (invoiceId: string, amount: number, note?: string) => Payment | null;
  addExpense: (input: NewExpenseInput) => Expense | null;
  /** Paga la quincena de un operario: crea el gasto SUELDO. Null si ya estaba pagada. */
  payPayroll: (payrollId: string, period: PayrollPeriod) => Expense | null;
  /** Elimina un gasto recién creado (solo para "Deshacer"). */
  undoExpense: (id: string) => void;
  setMachineStatus: (code: string, status: MachineStatus) => void;
  setMachinePhoto: (code: string, photo: string) => void;
  addMaintenanceRecord: (input: NewMaintenanceInput) => MaintenanceRecord;
  addQuote: (input: NewQuoteInput) => Quote;
  resetDemo: () => void;
}

function seedData(): ExcavalData {
  return {
    invoices: seedInvoices,
    expenses: seedExpenses,
    machines: seedMachines,
    clients: seedClients,
    payments: seedPayments,
    maintenanceRecords: seedMaintenanceRecords,
    quotes: seedQuotes,
    undoStack: {},
  };
}

/**
 * Estado de la demostración: compartido entre Inicio y los demás módulos, y
 * guardado en `sessionStorage`. Los cambios sobreviven a la navegación y a
 * recargar la página, pero se pierden al cerrar la pestaña (por eso se muestra
 * el aviso "Modo demostración"). En la Fase 2 esto se reemplaza por Supabase.
 */
export const useExcavalStore = create<ExcavalState>()(
  persist(
    (set, get) => ({
      ...seedData(),

      markInvoicePaid: (id) => {
        const state = get();
        const invoice = state.invoices.find((i) => i.id === id);
        if (!invoice) return null;
        const remaining = invoice.amount - invoicePaidAmount(id, state.payments);
        if (remaining <= 0) return null;

        const payment: Payment = {
          id: newId("ABO"),
          invoiceId: id,
          amount: remaining,
          date: today(),
          note: "Pago del saldo completo",
        };
        set((s) => ({
          payments: [payment, ...s.payments],
          undoStack: { ...s.undoStack, [id]: payment.id },
        }));
        return payment;
      },

      undoInvoicePaid: (id) =>
        set((state) => {
          const paymentId = state.undoStack[id];
          if (!paymentId) return state;
          const nextUndoStack = { ...state.undoStack };
          delete nextUndoStack[id];
          return {
            payments: state.payments.filter((p) => p.id !== paymentId),
            undoStack: nextUndoStack,
          };
        }),

      addAbono: (invoiceId, amount, note) => {
        const state = get();
        const invoice = state.invoices.find((i) => i.id === invoiceId);
        if (!invoice || !isValidAmount(amount)) return null;
        const remaining = invoice.amount - invoicePaidAmount(invoiceId, state.payments);
        if (amount > remaining) return null;

        const payment: Payment = {
          id: newId("ABO"),
          invoiceId,
          amount,
          date: today(),
          note,
        };
        set((s) => ({ payments: [payment, ...s.payments] }));
        return payment;
      },

      addExpense: (input) => {
        if (!isValidAmount(input.amount) || !input.desc.trim()) return null;
        const expense: Expense = {
          id: newId("GAS"),
          cat: input.cat,
          desc: input.desc.trim(),
          amount: input.amount,
          date: today(),
          machine: input.machine,
          photo: input.photo,
        };
        set((state) => ({ expenses: [expense, ...state.expenses] }));
        return expense;
      },

      payPayroll: (payrollId, period) => {
        const entry = seedPayroll.find((p) => p.id === payrollId);
        if (!entry) return null;
        const alreadyPaid = get().expenses.some(
          (e) => e.payrollId === payrollId && e.payrollPeriod === period
        );
        if (alreadyPaid) return null;

        const expense: Expense = {
          id: newId("GAS"),
          cat: "SUELDO",
          desc: `Sueldo ${payrollPeriodLabel(period)} · ${entry.name}`,
          amount: entry.amount,
          date: today(),
          machine: "—",
          photo: false,
          payrollId,
          payrollPeriod: period,
        };
        set((state) => ({ expenses: [expense, ...state.expenses] }));
        return expense;
      },

      undoExpense: (id) =>
        set((state) => ({ expenses: state.expenses.filter((e) => e.id !== id) })),

      setMachineStatus: (code, status) =>
        set((state) => ({
          machines: state.machines.map((m) =>
            m.code === code
              ? {
                  ...m,
                  status,
                  client: status === "WORKING" ? m.client : "Sin asignar",
                  since: "desde hoy",
                  updated: "Hoy · cambiado desde la obra",
                }
              : m
          ),
        })),

      setMachinePhoto: (code, photo) =>
        set((state) => ({
          machines: state.machines.map((m) => (m.code === code ? { ...m, photo } : m)),
        })),

      addMaintenanceRecord: (input) => {
        let expenseId: string | undefined;
        if (input.cost > 0) {
          const expense = get().addExpense({
            cat: "REPARACION",
            desc: input.reason,
            amount: input.cost,
            machine: input.machineCode,
            photo: input.hasInvoice,
          });
          expenseId = expense?.id;
        }

        const record: MaintenanceRecord = {
          id: newId("MNT"),
          machineCode: input.machineCode,
          reason: input.reason,
          startDate: today(),
          estimatedDays: input.estimatedDays,
          cost: input.cost,
          hasInvoice: input.hasInvoice,
          status: "EN_CURSO",
          expenseId,
        };

        set((state) => ({
          maintenanceRecords: [record, ...state.maintenanceRecords],
          machines: state.machines.map((m) =>
            m.code === input.machineCode
              ? {
                  ...m,
                  status: "MAINTENANCE",
                  client: "Sin asignar",
                  since: "desde hoy",
                  updated: "Hoy · cambiado desde la obra",
                }
              : m
          ),
        }));

        return record;
      },

      addQuote: (input) => {
        const quote: Quote = {
          id: newId("COT"),
          machineCode: input.machineCode,
          clientName: input.clientName,
          hours: input.hours,
          ratePerHour: input.ratePerHour,
          total: input.hours * input.ratePerHour,
          date: today(),
        };
        set((state) => ({ quotes: [quote, ...state.quotes] }));
        return quote;
      },

      resetDemo: () => set(seedData()),
    }),
    {
      name: "excaval-demo",
      version: STORE_VERSION,
      // Lo guardado con un formato anterior (fechas como "26 jul", facturas con
      // estado guardado) no se puede convertir con confianza: se descarta.
      migrate: () => seedData(),
      storage: createJSONStorage(() => sessionStorage),
      // Evita el desajuste de hidratación en Next: el primer render del
      // cliente usa el seed (igual que el servidor) y StoreHydrator
      // rehidrata desde sessionStorage justo después del mount.
      skipHydration: true,
      partialize: (state) => ({
        invoices: state.invoices,
        expenses: state.expenses,
        machines: state.machines,
        payments: state.payments,
        maintenanceRecords: state.maintenanceRecords,
        quotes: state.quotes,
        undoStack: state.undoStack,
      }),
    }
  )
);
