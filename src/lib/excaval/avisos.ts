import type { ExcavalData } from "./data";
import { addDays, daysBetween, dueLabel, formatShortDate, type ISODate } from "./dates";
import { formatMoney } from "./money";
import type { Expense, Incident, InvoiceView, MachineDocument, Payable, Rejection, ReviewItem } from "./types";
import { INCIDENT_LABEL } from "./types";

/**
 * "Para atender" (Inicio) y la campana: lo vencido, lo que vence en 3 días, lo
 * que espera a un socio y los gastos sin soporte (DISENO §10, D-006 etapa A,
 * D-010, D-014). Un mismo cálculo para los dos lugares, así nunca se contradicen.
 */

export type AvisoKind = "cobro" | "pago" | "aprobar" | "revisar" | "soporte" | "rechazo" | "documento" | "novedad";
export type AvisoGroup = "novedad" | "espera" | "vencido" | "pronto" | "soporte" | "documentos";

export interface Aviso {
  key: string;
  kind: AvisoKind;
  group: AvisoGroup;
  /** Quién o qué: cliente, proveedor o concepto. */
  title: string;
  /** Detalle corto: concepto y monto. */
  detail: string;
  /** "Venció hace 12 días" · "Por aprobar · Laura" · "Sin soporte". */
  status: string;
  tone: "danger" | "warn" | "info";
  amount: number;
  /** Para ordenar: más urgente primero. */
  sortDate: ISODate;
  invoice?: InvoiceView;
  payable?: Payable;
  review?: ReviewItem;
  expense?: Expense;
  rejection?: Rejection;
  document?: MachineDocument;
  incident?: Incident;
}

export const AVISO_GROUP_LABEL: Record<AvisoGroup, string> = {
  novedad: "Novedades de las máquinas",
  documentos: "Documentos que vencen en 30 días",
  espera: "Esperan tu visto bueno",
  vencido: "Vencido",
  pronto: "Vence pronto",
  soporte: "Gastos sin foto del recibo",
};

const SOPORTE_DIAS = 30;

const horaCo = new Intl.DateTimeFormat("es-CO", { timeZone: "America/Bogota", hour: "numeric", minute: "2-digit", hour12: true });
const diaCo = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota", year: "numeric", month: "2-digit", day: "2-digit" });
/** "hoy 3:22 p. m." o "12 dic 3:22 p. m." en hora de Colombia. */
function reportedAt(ts: string, hoy: ISODate): string {
  const d = new Date(ts);
  const day = diaCo.format(d);
  return `${day === hoy ? "hoy" : formatShortDate(day)} ${horaCo.format(d)}`;
}

export function buildAvisos(data: ExcavalData, invoices: InvoiceView[], hoy: ISODate): Aviso[] {
  const role = data.me.role;
  if (role === "accountant") return [];
  const limite = addDays(hoy, 3);
  const clientName = new Map(data.clients.map((c) => [c.id, c.name]));
  const avisos: Aviso[] = [];

  // Lo que espera a un socio (o, para la secretaria, lo que no se aprobó).
  if (role === "owner") {
    for (const p of data.payables.filter((x) => x.awaitingApproval)) {
      avisos.push({
        key: `aprobar:${p.id}`,
        kind: "aprobar",
        group: "espera",
        title: p.partyName || p.concept,
        detail: [formatMoney(p.remaining), p.partyName ? p.concept : null, dueLabel(p.dueOn, hoy)].filter(Boolean).join(" · "),
        status: `Por aprobar · ${p.createdBy}`,
        tone: "warn",
        amount: p.remaining,
        sortDate: p.dueOn,
        payable: p,
      });
    }
    for (const r of data.reviews) {
      avisos.push({
        key: `revisar:${r.settlementId}`,
        kind: "revisar",
        group: "espera",
        title: r.partyName || r.concept,
        detail: [formatMoney(r.amount), r.partyName ? r.concept : null].filter(Boolean).join(" · "),
        status: `Por revisar · ${r.recordedBy}`,
        tone: "info",
        amount: r.amount,
        sortDate: r.date,
        review: r,
      });
    }
  } else {
    for (const r of data.rejections) {
      avisos.push({
        key: `rechazo:${r.id}`,
        kind: "rechazo",
        group: "espera",
        title: r.partyName || r.concept,
        detail: [formatMoney(r.amount), r.partyName ? r.concept : null].filter(Boolean).join(" · "),
        status: `No aprobado · ${r.rejectedBy}`,
        tone: "danger",
        amount: r.amount,
        sortDate: r.dueOn,
        rejection: r,
      });
    }
  }

  // Cobros con saldo vencidos o por vencer.
  for (const inv of invoices) {
    if (inv.remaining <= 0 || inv.dueOn > limite) continue;
    const vencida = inv.dueOn < hoy;
    avisos.push({
      key: `cobro:${inv.id}`,
      kind: "cobro",
      group: vencida ? "vencido" : "pronto",
      title: clientName.get(inv.clientId) ?? "Cliente",
      detail: `Falta ${formatMoney(inv.remaining)} · ${inv.concept}`,
      status: dueLabel(inv.dueOn, hoy),
      tone: vencida ? "danger" : "warn",
      amount: inv.remaining,
      sortDate: inv.dueOn,
      invoice: inv,
    });
  }

  // Pagos por hacer vencidos o por vencer (los que esperan aprobación ya salieron arriba).
  for (const p of data.payables) {
    if (p.dueOn > limite) continue;
    if (p.awaitingApproval && role === "owner") continue;
    const vencido = p.dueOn < hoy;
    avisos.push({
      key: `pago:${p.id}`,
      kind: "pago",
      group: vencido ? "vencido" : "pronto",
      title: p.partyName || p.concept,
      detail: [formatMoney(p.remaining), p.partyName ? p.concept : null].filter(Boolean).join(" · "),
      status: p.awaitingApproval ? "Esperando aprobación de un socio" : dueLabel(p.dueOn, hoy),
      tone: vencido ? "danger" : "warn",
      amount: p.remaining,
      sortDate: p.dueOn,
      payable: p,
    });
  }

  // Gastos sin soporte del último mes (D-010). Uno por cuenta, aunque tenga varios pagos.
  const desde = addDays(hoy, -SOPORTE_DIAS);
  const vistos = new Set<string>();
  for (const e of data.expenses) {
    if (e.photo || e.cat === "SUELDO" || e.date < desde || vistos.has(e.obligationId)) continue;
    vistos.add(e.obligationId);
    avisos.push({
      key: `soporte:${e.obligationId}`,
      kind: "soporte",
      group: "soporte",
      title: e.desc,
      detail: `${formatShortDate(e.date)} · ${formatMoney(e.amount)}`,
      status: "Sin foto del recibo",
      tone: "danger",
      amount: e.amount,
      sortDate: e.date,
      expense: e,
    });
  }

  // Novedades de los operarios sin atender (agy Fase 5 §3d).
  const machineName = new Map(data.machines.map((m) => [m.code, m.name]));
  for (const i of data.incidents.filter((x) => !x.resolved)) {
    const grave = i.stopped || i.kind === "ACCIDENTE";
    avisos.push({
      key: `novedad:${i.id}`,
      kind: "novedad",
      group: "novedad",
      title: `${i.machineCode} · ${machineName.get(i.machineCode) ?? ""}`,
      detail: `${i.description.trim() ? `"${i.description.trim()}"` : "Sin comentario (ver foto)"} · Reportó ${i.by}, ${reportedAt(i.at, hoy)}`,
      status: `${INCIDENT_LABEL[i.kind]} · ${i.stopped ? "Máquina parada" : "Sigue trabajando"}`,
      tone: grave ? "danger" : "warn",
      amount: 0,
      sortDate: i.at.slice(0, 10),
      incident: i,
    });
  }

  // Documentos de las máquinas: vencidos y hoy arriba; a 7 días "pronto"; a 30 solo en la campana.
  for (const d of data.documents.filter((x) => !x.replaced)) {
    const dias = daysBetween(hoy, d.expiresOn);
    if (dias > 30) continue;
    avisos.push({
      key: `documento:${d.id}`,
      kind: "documento",
      group: dias <= 0 ? "vencido" : dias <= 7 ? "pronto" : "documentos",
      title: `${d.name} · ${d.machineCode}`,
      detail: machineName.get(d.machineCode) ?? "",
      status: dias < 0 ? `Venció hace ${-dias} día${dias === -1 ? "" : "s"}` : dias === 0 ? "Vence hoy" : dueLabel(d.expiresOn, hoy),
      tone: dias <= 0 ? "danger" : dias <= 7 ? "warn" : "info",
      amount: 0,
      sortDate: d.expiresOn,
      document: d,
    });
  }

  return avisos;
}

const GROUP_ORDER: AvisoGroup[] = ["novedad", "espera", "vencido", "pronto", "soporte", "documentos"];

/** Lista completa para la campana, agrupada y ordenada. */
export function groupAvisos(avisos: Aviso[]): { group: AvisoGroup; items: Aviso[] }[] {
  return GROUP_ORDER.map((group) => ({
    group,
    items: avisos
      .filter((a) => a.group === group)
      .sort((a, b) =>
        group === "soporte" ? b.sortDate.localeCompare(a.sortDate) : a.sortDate.localeCompare(b.sortDate)
      ),
  })).filter((g) => g.items.length > 0);
}

/**
 * Los 3 más urgentes para el Inicio (agy, Fase 3): primero lo que espera a un
 * socio y ya vence; luego lo vencido (lo más atrasado arriba); luego lo que vence
 * en 3 días; luego lo demás por aprobar o revisar; al final, como mucho un gasto
 * sin soporte si ya hay cosas de plata urgentes.
 */
export function topAvisos(avisos: Aviso[], hoy: ISODate, n = 3): Aviso[] {
  const rank = (a: Aviso): number => {
    if (a.kind === "novedad" && a.tone === "danger") return 0;
    if ((a.kind === "aprobar" || a.kind === "rechazo") && a.sortDate <= hoy) return 0;
    if (a.kind === "novedad") return 2;
    if (a.group === "vencido") return 1;
    if (a.group === "pronto") return 2;
    if (a.group === "espera") return 3;
    return 4;
  };
  const sorted = [...avisos].sort(
    (a, b) => rank(a) - rank(b) || daysBetween(b.sortDate, a.sortDate) || a.key.localeCompare(b.key)
  );
  // Los documentos a 8–30 días solo van en la campana: no tapan cobros ni pagos urgentes.
  const urgent = sorted.filter((a) => a.kind !== "soporte" && a.group !== "documentos");
  const soporte = sorted.filter((a) => a.kind === "soporte");
  const out = urgent.slice(0, n);
  const huecos = n - out.length;
  if (huecos > 0) out.push(...soporte.slice(0, out.length > 0 ? 1 : huecos));
  return out;
}

/** Lo que de verdad apura: el número rojo de la campana. Fotos y papeles a 30 días van en la lista, sin sumar. */
export function countUrgentes(avisos: Aviso[]): number {
  return avisos.filter((a) => a.group !== "soporte" && a.group !== "documentos").length;
}
