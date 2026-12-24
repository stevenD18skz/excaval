import { formatShortDate, type ISODate } from "./dates";
import { formatMoney } from "./money";

/**
 * "Cobrar por WhatsApp" (D-006 etapa A): abre WhatsApp con el mensaje escrito.
 * Gratis y sin API: el usuario solo toca Enviar. Textos de agy (Fase 3, §7).
 */

/** Número colombiano de 10 dígitos → 57XXXXXXXXXX. Null si no sirve. */
export function waNumber(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `57${digits}`;
  if (digits.length === 12 && digits.startsWith("57")) return digits;
  return null;
}

export function whatsappHref(phone: string, message: string): string | null {
  const number = waNumber(phone);
  return number ? `https://wa.me/${number}?text=${encodeURIComponent(message)}` : null;
}

function saludo(contact: string, me: string): string {
  const first = contact.trim().split(/\s+/)[0];
  return `Hola${first ? ` ${first}` : ""}, te saluda ${me} de EXCAVAL.`;
}

export function cobroMessage(opts: {
  contact: string;
  me: string;
  remaining: number;
  concept: string;
  reference: string | null;
  dueOn: ISODate;
  overdue: boolean;
}): string {
  const factura = opts.reference && opts.reference !== "sin número" ? ` (factura ${opts.reference})` : "";
  const fecha = formatShortDate(opts.dueOn);
  return opts.overdue
    ? `${saludo(opts.contact, opts.me)} Te escribo para recordar el saldo pendiente de ${formatMoney(opts.remaining)} por ${opts.concept}${factura}, que venció el ${fecha}. Quedo atento al comprobante de pago. Muchas gracias.`
    : `${saludo(opts.contact, opts.me)} Te comparto el recordatorio del saldo de ${formatMoney(opts.remaining)} por ${opts.concept}${factura}, con vencimiento el ${fecha}. Quedo atento. Muchas gracias.`;
}

export function clienteMessage(opts: {
  contact: string;
  me: string;
  client: string;
  total: number;
  count: number;
}): string {
  return `${saludo(opts.contact, opts.me)} Te escribo para revisar el saldo pendiente de ${opts.client}, que a la fecha suma ${formatMoney(opts.total)} en ${opts.count} factura${opts.count === 1 ? "" : "s"}. Quedo atento para coordinar el pago. Muchas gracias.`;
}

const bogotaDay = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota", year: "numeric", month: "2-digit", day: "2-digit" });
const bogotaHour = new Intl.DateTimeFormat("es-CO", { timeZone: "America/Bogota", hour: "numeric", minute: "2-digit", hour12: true });

/**
 * "Le escribiste hoy" · "Carlos le escribió hace 2 días" (agy Fase 4 §6).
 * Mide que se abrió WhatsApp, no que se envió (objeción 5 de agy).
 */
export function contactLabel(
  contacts: { at: string; by: string; byMe: boolean }[] | undefined,
  today: ISODate
): { text: string; today: boolean } | null {
  const last = contacts?.[0];
  if (!last) return null;
  const day = bogotaDay.format(new Date(last.at));
  const diff = Math.round((Date.parse(today) - Date.parse(day)) / 86400000);
  const who = last.byMe ? "Le escribiste" : `${last.by} le escribió`;
  const when =
    diff <= 0 ? "hoy" : diff === 1 ? "ayer" : diff <= 30 ? `hace ${diff} días` : `el ${formatShortDate(day)}`;
  return { text: `${who} ${when}`, today: diff <= 0 };
}

/** "Carlos abrió WhatsApp · 11 dic, 8:30 a. m." para el historial de la factura. */
export function contactHistoryLine(c: { at: string; by: string }): string {
  const date = new Date(c.at);
  return `${c.by} abrió WhatsApp · ${formatShortDate(bogotaDay.format(date))}, ${bogotaHour.format(date)}`;
}

/** Una cotización lista para enviar: WhatsApp pregunta a quién, porque el cliente puede no estar anotado. */
export function cotizacionHref(q: { machine: string; client: string; hours: number; rate: number; total: number }): string {
  const text = `Hola${q.client ? ` ${q.client}` : ""}, esta es la cotización de EXCAVAL.\n${q.machine}: ${q.hours} ${q.hours === 1 ? "hora" : "horas"} a ${formatMoney(q.rate)} la hora.\nTotal: ${formatMoney(q.total)}.`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
