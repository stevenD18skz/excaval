import { monthSummary, sumAmounts, type MonthSummary } from "./aggregates";
import { lastDayOfMonth, lastMonths, monthKey, monthShortName, shiftMonth, type ISODate, type MonthKey } from "./dates";
import type { Client, Expense, Invoice, Payment } from "./types";

/**
 * Datos de las gráficas (D-050). Base caja, solo movimientos anotados: un día o
 * un mes sin movimientos vale cero y nunca se completa con cifras inventadas.
 */

export interface DayPoint {
  date: ISODate;
  day: number;
  /** Acumulado del mes hasta ese día. */
  entro: number;
  salio: number;
}

export interface DaySeries {
  points: DayPoint[];
  /** Días que tiene el mes: la línea se detiene hoy, el eje no. */
  daysInMonth: number;
}

const dayOf = (iso: ISODate) => Number(iso.slice(8, 10));

/** Cómo se fue sumando lo que entró y lo que salió, día por día. */
export function daySeries(month: MonthKey, hoy: ISODate, payments: Payment[], expenses: Expense[]): DaySeries {
  const daysInMonth = dayOf(lastDayOfMonth(`${month}-01`));
  const last = monthKey(hoy) === month ? dayOf(hoy) : daysInMonth;
  const perDay = (items: { date: ISODate; amount: number }[]) => {
    const out = new Array<number>(daysInMonth + 1).fill(0);
    for (const i of items) if (monthKey(i.date) === month) out[Math.min(dayOf(i.date), last)] += i.amount;
    return out;
  };
  const ins = perDay(payments);
  const outs = perDay(expenses);
  let entro = 0;
  let salio = 0;
  const points = Array.from({ length: last }, (_, i) => {
    const day = i + 1;
    entro += ins[day];
    salio += outs[day];
    return { date: `${month}-${String(day).padStart(2, "0")}`, day, entro, salio };
  });
  return { points, daysInMonth };
}

/** El mes anterior, cortado en el mismo día si el mes pedido todavía va en curso: así se compara lo justo. */
export function previousPeriod(month: MonthKey, hoy: ISODate, payments: Payment[], expenses: Expense[]) {
  const prev = shiftMonth(month, -1);
  const partial = monthKey(hoy) === month && hoy < lastDayOfMonth(hoy);
  const cut = partial ? dayOf(hoy) : 31;
  const inPrev = <T extends { date: ISODate }>(items: T[]) => items.filter((i) => monthKey(i.date) === prev && dayOf(i.date) <= cut);
  return { key: prev, partial, entro: sumAmounts(inPrev(payments)), salio: sumAmounts(inPrev(expenses)) };
}

/** Quita los meses vacíos del principio: la gráfica empieza donde empieza la historia. */
function fromFirstMovement(months: MonthSummary[]): MonthSummary[] {
  const first = months.findIndex((m) => m.entro > 0 || m.salio > 0);
  return first < 0 ? [] : months.slice(first);
}

/** Hasta `n` meses terminando en `month`, desde el primero con movimientos. */
export function monthSeries(month: MonthKey, n: number, payments: Payment[], expenses: Expense[]): MonthSummary[] {
  return fromFirstMovement(lastMonths(`${month}-01`, n).map((key) => monthSummary(key, payments, expenses)));
}

/** Lo que facturó (cobrado o no) y lo que gastó una máquina en cada mes. */
export function machineMonthSeries(code: string, month: MonthKey, n: number, invoices: Invoice[], expenses: Expense[]): MonthSummary[] {
  const own = invoices.filter((i) => i.machineCode === code);
  const spent = expenses.filter((e) => e.machine === code);
  return fromFirstMovement(
    lastMonths(`${month}-01`, n).map((key) => ({
      key,
      label: monthShortName(key),
      entro: sumAmounts(own.filter((i) => monthKey(i.issuedOn) === key)),
      salio: sumAmounts(spent.filter((e) => monthKey(e.date) === key)),
    }))
  );
}

/** Quién pagó en el mes, de más a menos. */
export function paidByClient(month: MonthKey, invoices: Invoice[], payments: Payment[], clients: Client[]) {
  const clientOf = new Map(invoices.map((i) => [i.id, i.clientId]));
  const totals = new Map<string, number>();
  for (const p of payments) {
    const id = clientOf.get(p.invoiceId);
    if (id && monthKey(p.date) === month) totals.set(id, (totals.get(id) ?? 0) + p.amount);
  }
  return clients
    .filter((c) => totals.has(c.id))
    .map((c) => ({ id: c.id, name: c.name, amount: totals.get(c.id)! }))
    .sort((a, b) => b.amount - a.amount);
}

/** Tope redondo del eje y sus marcas (0, mitad, tope), en pesos. */
export function niceScale(max: number): { top: number; ticks: number[] } {
  if (max <= 0) return { top: 1, ticks: [0] };
  const pow = 10 ** Math.floor(Math.log10(max));
  const top = [1, 2, 3, 4, 5, 6, 8, 10].map((k) => k * pow).find((v) => v >= max)!;
  return { top, ticks: [0, top / 2, top] };
}
