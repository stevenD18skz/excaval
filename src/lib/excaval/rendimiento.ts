import { monthKey, shiftMonth, type ISODate } from "./dates";
import type { Expense, Invoice, MeterReading } from "./types";

/**
 * Rentabilidad por hora (o por km) de una máquina (agy Fase 5 §1d). Las horas
 * trabajadas salen de las lecturas: la última del periodo menos la última antes
 * de empezar (o la primera del periodo si no hay una anterior). Con menos de dos
 * lecturas no se puede calcular y se dice así (sin inventar).
 */
export interface HourStats {
  worked: number | null; // horas o km del periodo
  from: number | null;
  to: number | null;
  ingresos: number;
  egresos: number;
  neta: number;
  perUnit: number | null; // lo que deja por hora/km
  ingresoPorUnidad: number | null;
  costoPorUnidad: number | null;
}

export type Periodo = "mes" | "trimestre" | "todo";

export function periodRange(month: string, periodo: Periodo): { start: ISODate; end: ISODate } {
  const first = periodo === "mes" ? month : periodo === "trimestre" ? shiftMonth(month, -2) : "0000-01";
  const next = shiftMonth(month, 1);
  return { start: `${first}-01`, end: `${next}-01` }; // end exclusivo
}

export function hourStats(
  code: string,
  readings: MeterReading[],
  invoices: Invoice[],
  expenses: Expense[],
  start: ISODate,
  end: ISODate
): HourStats {
  const own = readings.filter((r) => r.machineCode === code).sort((a, b) => a.date.localeCompare(b.date));
  const before = own.filter((r) => r.date < start).pop();
  const inside = own.filter((r) => r.date >= start && r.date < end);
  const last = inside[inside.length - 1];
  const base = before ?? inside[0];
  const worked = last && base && last !== base ? Math.max(0, last.reading - base.reading) : null;

  const ingresos = invoices
    .filter((i) => i.machineCode === code && i.issuedOn >= start && i.issuedOn < end)
    .reduce((a, i) => a + i.amount, 0);
  const egresos = expenses
    .filter((e) => e.machine === code && e.date >= start && e.date < end)
    .reduce((a, e) => a + e.amount, 0);
  const neta = ingresos - egresos;
  const ok = worked !== null && worked > 0;
  return {
    worked,
    from: base?.reading ?? null,
    to: last?.reading ?? null,
    ingresos,
    egresos,
    neta,
    perUnit: ok ? Math.round(neta / worked) : null,
    ingresoPorUnidad: ok ? Math.round(ingresos / worked) : null,
    costoPorUnidad: ok ? Math.round(egresos / worked) : null,
  };
}

export function currentMonth(today: ISODate): string {
  return monthKey(today);
}

/**
 * Lee lo que escribió el usuario en el campo de lectura. El teclado de Android
 * pone "." como decimal ("14820.5"); solo se toma "." como separador de miles si
 * va seguido de exactamente tres dígitos ("14.820") o si hay una coma decimal.
 */
export function parseReading(value: string): number {
  const v = value.trim();
  if (!v) return NaN;
  const raw = v.includes(",")
    ? v.replace(/\./g, "").replace(",", ".")
    : v.replace(/\.(?=\d{3}(?!\d))/g, "");
  return Number(raw);
}
