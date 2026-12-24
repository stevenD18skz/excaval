/**
 * Fechas de negocio de EXCAVAL.
 *
 * Todas las fechas se guardan como texto ISO `YYYY-MM-DD` (sin hora) y "hoy"
 * se calcula en hora de Colombia, no en la del servidor ni la del navegador.
 * Para pruebas y demos se puede fijar el día con `NEXT_PUBLIC_EXCAVAL_HOY`
 * (por ejemplo `NEXT_PUBLIC_EXCAVAL_HOY=2026-12-12`). Ver DECISIONES D-020.
 */

export type ISODate = string;

const TIME_ZONE = "America/Bogota";
const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

const MONTHS_SHORT = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const MONTHS_LONG = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];
const WEEKDAYS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

const bogotaFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Hoy en Colombia, como `YYYY-MM-DD`. */
export function today(): ISODate {
  const fixed = process.env.NEXT_PUBLIC_EXCAVAL_HOY;
  if (fixed && ISO_RE.test(fixed)) return fixed;
  return bogotaFormatter.format(new Date());
}

function toUtc(iso: ISODate): Date {
  return new Date(`${iso}T00:00:00Z`);
}

function fromUtc(date: Date): ISODate {
  return date.toISOString().slice(0, 10);
}

export function addDays(iso: ISODate, days: number): ISODate {
  return fromUtc(new Date(toUtc(iso).getTime() + days * DAY_MS));
}

/** Días de `from` a `to` (positivo si `to` es posterior). */
export function daysBetween(from: ISODate, to: ISODate): number {
  return Math.round((toUtc(to).getTime() - toUtc(from).getTime()) / DAY_MS);
}

// ---------- Meses ----------

/** `2026-12` */
export type MonthKey = string;

export function monthKey(iso: ISODate): MonthKey {
  return iso.slice(0, 7);
}

export function firstDayOfMonth(iso: ISODate): ISODate {
  return `${iso.slice(0, 7)}-01`;
}

export function lastDayOfMonth(iso: ISODate): ISODate {
  const d = toUtc(firstDayOfMonth(iso));
  return fromUtc(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)));
}

/** Suma (o resta) meses a una clave de mes. */
export function shiftMonth(key: MonthKey, delta: number): MonthKey {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return fromUtc(d).slice(0, 7);
}

/** Últimos `n` meses terminando en el de `iso`, del más antiguo al más reciente. */
export function lastMonths(iso: ISODate, n: number): MonthKey[] {
  const current = monthKey(iso);
  return Array.from({ length: n }, (_, i) => shiftMonth(current, i - (n - 1)));
}

/** Mes pedido en la dirección (`?mes=`): si no es válido o no ha llegado, el actual. */
export function parseMonth(value: string | null, current: MonthKey): MonthKey {
  return value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value) && value <= current ? value : current;
}

function monthIndex(key: MonthKey): number {
  return Number(key.slice(5, 7)) - 1;
}

/** `dic` */
export function monthShortName(key: MonthKey): string {
  return MONTHS_SHORT[monthIndex(key)];
}

/** `diciembre` */
export function monthName(key: MonthKey): string {
  return MONTHS_LONG[monthIndex(key)];
}

/** `diciembre 2026` */
export function monthYearLabel(key: MonthKey): string {
  return `${monthName(key)} ${key.slice(0, 4)}`;
}

export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// ---------- Formato de fechas ----------

/** `22 jul` */
export function formatShortDate(iso: ISODate): string {
  const d = toUtc(iso);
  return `${d.getUTCDate()} ${MONTHS_SHORT[d.getUTCMonth()]}`;
}

/** `22 jul 2026` */
export function formatLongDate(iso: ISODate): string {
  return `${formatShortDate(iso)} ${iso.slice(0, 4)}`;
}

function weekday(iso: ISODate): string {
  return WEEKDAYS[toUtc(iso).getUTCDay()];
}

/**
 * Vencimiento en palabras, relativo a hoy (DISENO.md §7):
 * "Venció hace 12 días" · "Vence hoy" · "Vence mañana" ·
 * "Vence el viernes 28 jul (en 3 días)" · "Vence el 15 ene".
 */
export function dueLabel(dueOn: ISODate, todayIso: ISODate): string {
  const diff = daysBetween(todayIso, dueOn);
  if (diff < 0) {
    const days = -diff;
    return `Venció hace ${days} día${days === 1 ? "" : "s"}`;
  }
  if (diff === 0) return "Vence hoy";
  if (diff === 1) return "Vence mañana";
  if (diff <= 7) return `Vence el ${weekday(dueOn)} ${formatShortDate(dueOn)} (en ${diff} días)`;
  return `Vence el ${formatShortDate(dueOn)}`;
}

/** Lo mismo en corto, para una etiqueta: "Venció hace 9 días" · "Vence en 3 días" · "Vence 15 ene". */
export function dueShort(dueOn: ISODate, todayIso: ISODate): string {
  const diff = daysBetween(todayIso, dueOn);
  if (diff > 7) return `Vence ${formatShortDate(dueOn)}`;
  return diff > 1 ? `Vence en ${diff} días` : dueLabel(dueOn, todayIso);
}

/** `Miércoles 23 de diciembre` */
export function todayLabel(iso: ISODate): string {
  return capitalize(`${weekday(iso)} ${Number(iso.slice(8, 10))} de ${monthName(monthKey(iso))}`);
}

// ---------- Quincenas (nómina) ----------

/** `2026-12-Q1` (días 1–15) o `2026-12-Q2` (16–fin de mes). */
export type PayrollPeriod = string;

export function payrollPeriodOf(iso: ISODate): PayrollPeriod {
  const day = Number(iso.slice(8, 10));
  return `${monthKey(iso)}-${day <= 15 ? "Q1" : "Q2"}`;
}

export function previousPayrollPeriod(period: PayrollPeriod): PayrollPeriod {
  const key = period.slice(0, 7);
  return period.endsWith("Q2") ? `${key}-Q1` : `${shiftMonth(key, -1)}-Q2`;
}

/** Último día de la quincena. */
export function payrollPeriodEnd(period: PayrollPeriod): ISODate {
  const key = period.slice(0, 7);
  return period.endsWith("Q1") ? `${key}-15` : lastDayOfMonth(`${key}-01`);
}

/** `2da quincena de diciembre` */
export function payrollPeriodLabel(period: PayrollPeriod): string {
  const key = period.slice(0, 7);
  return `${period.endsWith("Q1") ? "1ra" : "2da"} quincena de ${monthName(key)}`;
}

export function nextPayrollPeriod(period: PayrollPeriod): PayrollPeriod {
  const month = period.slice(0, 7);
  return period.endsWith("Q1") ? `${month}-Q2` : `${shiftMonth(month, 1)}-Q1`;
}

/** Quincena pedida en la dirección (`?q=`): si no es válida o no ha llegado, la actual. */
export function parsePayrollPeriod(value: string | null, current: PayrollPeriod): PayrollPeriod {
  return value && /^\d{4}-(0[1-9]|1[0-2])-Q[12]$/.test(value) && value <= current ? (value as PayrollPeriod) : current;
}
