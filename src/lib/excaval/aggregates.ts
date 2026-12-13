import type {
  Expense,
  ExpenseCat,
  Invoice,
  InvoiceView,
  Machine,
  MachineStatus,
  Payment,
  PayrollEntry,
} from "./types";
import { EXPENSE_CAT_META } from "./types";
import {
  dueLabel,
  formatLongDate,
  formatShortDate,
  lastMonths,
  monthKey,
  monthShortName,
  type ISODate,
  type MonthKey,
  type PayrollPeriod,
} from "./dates";

// ---------- Facturas: estado derivado de los abonos (D-004) ----------

/** Suma de abonos ya registrados contra una factura puntual. */
export function invoicePaidAmount(invoiceId: string, payments: Payment[]): number {
  return payments
    .filter((p) => p.invoiceId === invoiceId)
    .reduce((acc, p) => acc + p.amount, 0);
}

/** Calcula estado, saldo, mora y etiquetas de una factura a partir de sus abonos. */
export function buildInvoiceView(
  invoice: Invoice,
  payments: Payment[],
  todayIso: ISODate
): InvoiceView {
  const own = payments.filter((p) => p.invoiceId === invoice.id);
  const paidAmount = own.reduce((acc, p) => acc + p.amount, 0);
  const remaining = Math.max(0, invoice.amount - paidAmount);
  const status = remaining === 0 ? "PAID" : paidAmount > 0 ? "PARTIAL" : "PENDING";
  const paidOn =
    status === "PAID" ? own.map((p) => p.date).sort().pop() : undefined;
  const overdue = status !== "PAID" && invoice.dueOn < todayIso;

  return {
    ...invoice,
    status,
    paidAmount,
    remaining,
    overdue,
    paidOn,
    dateLabel: formatLongDate(invoice.issuedOn),
    dueLabel: paidOn ? `Pagada el ${formatShortDate(paidOn)}` : dueLabel(invoice.dueOn, todayIso),
  };
}

/** Vistas de todas las facturas, la más reciente primero. */
export function buildInvoiceViews(
  invoices: Invoice[],
  payments: Payment[],
  todayIso: ISODate
): InvoiceView[] {
  return invoices
    .map((i) => buildInvoiceView(i, payments, todayIso))
    .sort((a, b) => b.issuedOn.localeCompare(a.issuedOn));
}

/** Lo que falta por cobrar en total (saldo real, descontando abonos). */
export function porCobrar(views: InvoiceView[]): number {
  return views.reduce((acc, v) => acc + v.remaining, 0);
}

export function vencidas(views: InvoiceView[]): number {
  return views.filter((v) => v.overdue).length;
}

// ---------- Periodos ----------

function inMonth<T extends { date: ISODate }>(items: T[], key: MonthKey): T[] {
  return items.filter((i) => monthKey(i.date) === key);
}

export function sumAmounts(items: { amount: number }[]): number {
  return items.reduce((acc, i) => acc + i.amount, 0);
}

export interface MonthSummary {
  key: MonthKey;
  /** `dic` */
  label: string;
  /** Plata que entró: abonos y pagos recibidos en el mes. COP. */
  entro: number;
  /** Plata que salió: gastos y sueldos pagados en el mes. COP. */
  salio: number;
}

export function monthSummary(
  key: MonthKey,
  payments: Payment[],
  expenses: Expense[]
): MonthSummary {
  return {
    key,
    label: monthShortName(key),
    entro: sumAmounts(inMonth(payments, key)),
    salio: sumAmounts(inMonth(expenses, key)),
  };
}

/** Resumen de un mes: base caja, solo movimientos reales (D-005). */
export function computeMonth(
  key: MonthKey,
  invoices: Invoice[],
  payments: Payment[],
  expenses: Expense[]
) {
  const monthPayments = inMonth(payments, key);
  const monthExpenses = inMonth(expenses, key);
  const entro = sumAmounts(monthPayments);
  const salio = sumAmounts(monthExpenses);
  const nominaMes = sumAmounts(monthExpenses.filter((e) => e.cat === "SUELDO"));

  return {
    key,
    entro,
    salio,
    /** Entró − salió. No es la plata en el banco (D-005, D-007). */
    balance: entro - salio,
    pagosRecibidos: monthPayments.length,
    gastos: monthExpenses.length,
    nomina: nominaMes,
    gastosOp: salio - nominaMes,
    facturado: sumAmounts(invoices.filter((i) => monthKey(i.issuedOn) === key)),
    expenses: monthExpenses,
  };
}

/** Los últimos `n` meses (el actual incluido), del más antiguo al más reciente. */
export function monthHistory(
  todayIso: ISODate,
  n: number,
  payments: Payment[],
  expenses: Expense[]
): MonthSummary[] {
  return lastMonths(todayIso, n).map((key) => monthSummary(key, payments, expenses));
}

// ---------- Nómina ----------

export interface PayrollStatus extends PayrollEntry {
  paid: boolean;
  /** Gasto que registró el pago, si ya se pagó. */
  expenseId?: string;
}

/** Quién ya cobró la quincena: se deduce de los gastos SUELDO de ese periodo. */
export function payrollStatus(
  payroll: PayrollEntry[],
  expenses: Expense[],
  period: PayrollPeriod
): PayrollStatus[] {
  return payroll.map((entry) => {
    const expense = expenses.find(
      (e) => e.payrollId === entry.id && e.payrollPeriod === period
    );
    return { ...entry, paid: !!expense, expenseId: expense?.id };
  });
}

// ---------- Flota ----------

export function fleetCounts(machines: Machine[]): Record<MachineStatus, number> {
  return {
    WORKING: machines.filter((m) => m.status === "WORKING").length,
    AVAILABLE: machines.filter((m) => m.status === "AVAILABLE").length,
    MAINTENANCE: machines.filter((m) => m.status === "MAINTENANCE").length,
  };
}

// ---------- Desglose de gastos ----------

export interface BreakdownItem {
  cat: ExpenseCat;
  label: string;
  amount: number;
  /** Participación sobre el total de egresos. */
  pct: number;
  /** Participación sobre la categoría de mayor gasto — controla el ancho de la barra. */
  barPct: number;
  fill: string;
}

const BREAKDOWN_ORDER: ExpenseCat[] = [
  "SUELDO",
  "COMBUSTIBLE",
  "REPUESTO",
  "REPARACION",
  "CUOTA_CREDITO",
  "PARQUEADERO",
  "SEGURO_SOAT",
  "ARRIENDO",
  "SERVICIOS",
  "IMPUESTO",
  "OTRO",
];

/** Las 5 de siempre se muestran aunque estén en cero; las demás, solo si hubo gasto. */
const BREAKDOWN_ALWAYS = new Set<ExpenseCat>(["SUELDO", "COMBUSTIBLE", "REPUESTO", "REPARACION", "OTRO"]);

const BREAKDOWN_FILL: Record<ExpenseCat, string> = {
  SUELDO: "var(--ink)",
  COMBUSTIBLE: "var(--accent-500)",
  REPUESTO: "var(--text-3)",
  REPARACION: "var(--accent-700)",
  OTRO: "#c9c9c4",
  CUOTA_CREDITO: "var(--ink)",
  PARQUEADERO: "var(--text-3)",
  SEGURO_SOAT: "var(--accent-700)",
  ARRIENDO: "var(--ink)",
  SERVICIOS: "var(--text-3)",
  IMPUESTO: "var(--accent-700)",
};

/** "A dónde se fue el dinero": desglose de egresos por categoría, en orden fijo. */
export function expenseBreakdown(expenses: Expense[]): BreakdownItem[] {
  const total = sumAmounts(expenses);
  const byCat = BREAKDOWN_ORDER.map((cat) => ({
    cat,
    amount: sumAmounts(expenses.filter((e) => e.cat === cat)),
  })).filter((c) => BREAKDOWN_ALWAYS.has(c.cat) || c.amount > 0);
  const max = Math.max(...byCat.map((c) => c.amount), 1);

  return byCat.map(({ cat, amount }) => ({
    cat,
    label: EXPENSE_CAT_META[cat].label,
    amount,
    pct: total > 0 ? Math.round((amount / total) * 100) : 0,
    barPct: Math.round((amount / max) * 100),
    fill: BREAKDOWN_FILL[cat],
  }));
}

// ---------- Rentabilidad por máquina ----------

export interface MachineFinancials {
  code: string;
  name: string;
  /** Lo facturado por la máquina (cobrado o no). */
  ingresos: number;
  /** Gastos atribuidos a la máquina. */
  egresos: number;
  neta: number;
  margen: number;
}

function financialsForCode(
  code: string,
  invoices: Invoice[],
  expenses: Expense[]
): Omit<MachineFinancials, "code" | "name"> {
  const ingresos = sumAmounts(invoices.filter((i) => i.machineCode === code));
  const egresos = sumAmounts(expenses.filter((e) => e.machine === code));
  const neta = ingresos - egresos;
  return {
    ingresos,
    egresos,
    neta,
    margen: ingresos > 0 ? Math.round((neta / ingresos) * 100) : 0,
  };
}

/** Cuánto ha facturado y gastado cada máquina — atribución por Invoice.machineCode / Expense.machine. */
export function machineFinancials(
  machines: Machine[],
  invoices: Invoice[],
  expenses: Expense[]
): MachineFinancials[] {
  return machines.map((m) => ({
    code: m.code,
    name: m.name,
    ...financialsForCode(m.code, invoices, expenses),
  }));
}

/** Igual que machineFinancials pero para una sola máquina — usado en el tab Rendimiento. */
export function machineFinancialsFor(
  code: string,
  invoices: Invoice[],
  expenses: Expense[]
): Omit<MachineFinancials, "code" | "name"> {
  return financialsForCode(code, invoices, expenses);
}

export interface MachineMovement {
  kind: "income" | "expense";
  id: string;
  /** Categoría del gasto (para su icono); "income" si es una factura. */
  icon: ExpenseCat | "income";
  title: string;
  sub: string;
  amount: number;
  date: ISODate;
  href: string;
}

/** Historial de movimientos (facturas + salidas) de una máquina puntual, más reciente primero. */
export function machineMovements(
  code: string,
  invoices: Invoice[],
  expenses: Expense[]
): MachineMovement[] {
  const income: MachineMovement[] = invoices
    .filter((i) => i.machineCode === code)
    .map((i) => ({
      kind: "income",
      id: i.id,
      icon: "income",
      title: i.concept,
      sub: `Facturado · ${formatShortDate(i.issuedOn)}`,
      amount: i.amount,
      date: i.issuedOn,
      href: `/cobros?factura=${i.id}`,
    }));

  const expense: MachineMovement[] = expenses
    .filter((e) => e.machine === code)
    .map((e) => ({
      kind: "expense",
      id: e.id,
      icon: e.cat,
      title: e.desc,
      sub: `${EXPENSE_CAT_META[e.cat].label} · ${formatShortDate(e.date)}`,
      amount: e.amount,
      date: e.date,
      href: `/pagos?tab=gastos&cat=${e.cat}`,
    }));

  return [...income, ...expense].sort((a, b) => b.date.localeCompare(a.date));
}
