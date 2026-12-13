import type { ExcavalData } from "./data";
import { addDays, daysBetween, dueLabel, formatShortDate, type ISODate } from "./dates";
import { formatMoney } from "./money";
import type { Expense, InvoiceView, Payable, Rejection, ReviewItem } from "./types";

/**
 * "Para atender" (Inicio) y la campana: lo vencido, lo que vence en 3 días, lo
 * que espera a un socio y los gastos sin soporte (DISENO §10, D-006 etapa A,
 * D-010, D-014). Un mismo cálculo para los dos lugares, así nunca se contradicen.
 */

export type AvisoKind = "cobro" | "pago" | "aprobar" | "revisar" | "soporte" | "rechazo";
export type AvisoGroup = "espera" | "vencido" | "pronto" | "soporte";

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
}

export const AVISO_GROUP_LABEL: Record<AvisoGroup, string> = {
  espera: "Esperan tu visto bueno",
  vencido: "Vencido",
  pronto: "Vence en los próximos 3 días",
  soporte: "Gastos sin foto de soporte",
};

const SOPORTE_DIAS = 30;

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
        detail: `${p.concept} · ${formatMoney(p.remaining)} · ${dueLabel(p.dueOn, hoy)}`,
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
        detail: `${r.concept} · ${formatMoney(r.amount)}`,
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
        detail: `${r.concept} · ${formatMoney(r.amount)}`,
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
      detail: `${inv.concept} · falta ${formatMoney(inv.remaining)}`,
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
      detail: `${p.concept} · ${formatMoney(p.remaining)}`,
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
      status: "Sin soporte",
      tone: "danger",
      amount: e.amount,
      sortDate: e.date,
      expense: e,
    });
  }

  return avisos;
}

const GROUP_ORDER: AvisoGroup[] = ["espera", "vencido", "pronto", "soporte"];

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
    if ((a.kind === "aprobar" || a.kind === "rechazo") && a.sortDate <= hoy) return 0;
    if (a.group === "vencido") return 1;
    if (a.group === "pronto") return 2;
    if (a.group === "espera") return 3;
    return 4;
  };
  const sorted = [...avisos].sort(
    (a, b) => rank(a) - rank(b) || daysBetween(b.sortDate, a.sortDate) || a.key.localeCompare(b.key)
  );
  const urgent = sorted.filter((a) => a.kind !== "soporte");
  const soporte = sorted.filter((a) => a.kind === "soporte");
  const out = urgent.slice(0, n);
  const huecos = n - out.length;
  if (huecos > 0) out.push(...soporte.slice(0, out.length > 0 ? 1 : huecos));
  return out;
}
