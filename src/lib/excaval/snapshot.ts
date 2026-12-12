import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Member } from "@/lib/auth/dal";
import type { Tables } from "@/lib/supabase/database.types";
import type { ExcavalData } from "./data";
import { formatShortDate, today, type ISODate, type PayrollPeriod } from "./dates";
import type {
  Client,
  Expense,
  ExpenseCat,
  Invoice,
  Machine,
  MachineSpec,
  MaintenanceRecord,
  Payment,
  PayrollEntry,
  Quote,
} from "./types";

type Supabase = Awaited<ReturnType<typeof createClient>>;
const PAGE = 1000; // tope de filas por consulta de la API de Supabase

/** Lee todas las filas de una consulta, de a 1000, para no cortar en silencio. */
async function fetchAll<T>(
  query: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await query(from, from + PAGE - 1);
    if (error) throw new Error(`No se pudieron leer los datos: ${error.message}`);
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE) return rows;
  }
}

const UI_CATEGORIES: ReadonlySet<string> = new Set(["REPUESTO", "REPARACION", "COMBUSTIBLE", "OTRO", "SUELDO"]);

/** Las categorías nuevas (parqueadero, SOAT, cuota…) se muestran como "Otros" hasta la Fase 3. */
function uiCategory(category: string | null): ExpenseCat {
  return category && UI_CATEGORIES.has(category) ? (category as ExpenseCat) : "OTRO";
}

/** "[2026-12-01,2026-12-16)" → "2026-12-Q1" */
function payrollPeriodOf(range: unknown): PayrollPeriod | undefined {
  if (typeof range !== "string") return undefined;
  const match = /(\d{4}-\d{2})-(\d{2})/.exec(range);
  if (!match) return undefined;
  return `${match[1]}-${Number(match[2]) <= 15 ? "Q1" : "Q2"}`;
}

const bogotaDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Bogota",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const bogotaTime = new Intl.DateTimeFormat("es-CO", {
  timeZone: "America/Bogota",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

function dayOf(timestamp: string): ISODate {
  return bogotaDate.format(new Date(timestamp));
}

/** "Hoy 06:40 · Socio" o "9 dic · Secretaria" */
function updatedLabel(timestamp: string, who: string | undefined): string {
  const day = dayOf(timestamp);
  const when =
    day === today() ? `Hoy ${bogotaTime.format(new Date(timestamp))}` : formatShortDate(day);
  return who ? `${when} · ${who}` : when;
}

function meterLabel(reading: number | null, unit: string): string {
  if (reading === null) return "Sin dato";
  return `${reading.toLocaleString("es-CO", { maximumFractionDigits: 1 })} ${unit}`;
}

function specsOf(value: unknown): MachineSpec[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) =>
    item && typeof item === "object" && "label" in item && "value" in item
      ? [{ label: String(item.label), value: String(item.value) }]
      : []
  );
}

async function signedPhotoUrls(supabase: Supabase, keys: string[]): Promise<Map<string, string>> {
  const urls = new Map<string, string>();
  if (keys.length === 0) return urls;
  // 1 hora: alcanza para una visita; al volver a cargar se firma de nuevo.
  const { data } = await supabase.storage.from("maquinas").createSignedUrls(keys, 3600);
  for (const item of data ?? []) {
    if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl);
  }
  return urls;
}

/**
 * Lee la empresa del usuario y la adapta a los tipos visuales. Todo pasa por RLS:
 * si la membresía no es válida, la base no devuelve nada.
 */
export const loadSnapshot = cache(async (member: Member): Promise<ExcavalData> => {
  const supabase = await createClient();

  const [parties, machineRows, obligations, settlements, maintenance, quoteRows, members] =
    await Promise.all([
      fetchAll<Tables<"parties">>((a, b) =>
        supabase.from("parties").select("*").eq("active", true).order("name").range(a, b)
      ),
      fetchAll<Tables<"machines">>((a, b) =>
        supabase.from("machines").select("*").order("sort_order").order("code").range(a, b)
      ),
      fetchAll<Tables<"obligations">>((a, b) =>
        supabase
          .from("obligations")
          .select("*")
          .is("voided_at", null)
          .order("issued_on", { ascending: false })
          .order("created_at", { ascending: false })
          .range(a, b)
      ),
      fetchAll<Tables<"settlements">>((a, b) =>
        supabase.from("settlements").select("*").order("occurred_on", { ascending: false }).range(a, b)
      ),
      fetchAll<Tables<"maintenance_records">>((a, b) =>
        supabase.from("maintenance_records").select("*").order("started_on", { ascending: false }).range(a, b)
      ),
      fetchAll<Tables<"quotes">>((a, b) =>
        supabase
          .from("quotes")
          .select("*")
          .order("quoted_on", { ascending: false })
          .order("created_at", { ascending: false })
          .range(a, b)
      ),
      fetchAll<Pick<Tables<"memberships">, "user_id" | "display_name">>((a, b) =>
        supabase.from("memberships").select("user_id, display_name").range(a, b)
      ),
    ]);

  const memberName = new Map(members.map((m) => [m.user_id, m.display_name]));
  const partyById = new Map(parties.map((p) => [p.id, p]));
  const machineCode = new Map(machineRows.map((m) => [m.id, m.code]));
  const obligationById = new Map(obligations.map((o) => [o.id, o]));

  // Movimientos vigentes: sin los reversos ni los movimientos que se reversaron.
  const reversed = new Set(settlements.flatMap((s) => (s.reverses_id ? [s.reverses_id] : [])));
  const live = settlements.filter((s) => !s.reverses_id && !reversed.has(s.id));
  const paidByObligation = new Map<string, number>();
  for (const s of live) {
    paidByObligation.set(s.obligation_id, (paidByObligation.get(s.obligation_id) ?? 0) + s.amount_cop);
  }

  const invoices: Invoice[] = obligations
    .filter((o) => o.direction === "receivable")
    .map((o) => ({
      id: o.id,
      reference: o.reference ?? "sin número",
      clientId: o.party_id ?? "",
      machineCode: (o.machine_id && machineCode.get(o.machine_id)) || "—",
      concept: o.concept,
      amount: o.amount_cop,
      issuedOn: o.issued_on,
      dueOn: o.due_on,
      photo: o.paper_support,
    }));

  const payments: Payment[] = live
    .filter((s) => obligationById.get(s.obligation_id)?.direction === "receivable")
    .map((s) => ({
      id: s.id,
      invoiceId: s.obligation_id,
      amount: s.amount_cop,
      date: s.occurred_on,
      note: s.note ?? undefined,
    }));

  // Salidas: lo que de verdad se pagó (base caja). Un gasto deshecho no aparece.
  const expenses: Expense[] = obligations
    .filter((o) => o.direction === "payable" && (paidByObligation.get(o.id) ?? 0) > 0)
    .map((o) => ({
      id: o.id,
      cat: uiCategory(o.category),
      desc: o.concept,
      amount: paidByObligation.get(o.id) ?? 0,
      date: o.issued_on,
      machine: (o.machine_id && machineCode.get(o.machine_id)) || "—",
      photo: o.paper_support,
      payrollId: o.payroll_period && o.party_id ? o.party_id : undefined,
      payrollPeriod: payrollPeriodOf(o.payroll_period),
    }));

  const photoKeys = machineRows.flatMap((m) => (m.photo_key ? [m.photo_key] : []));
  const photoUrls = await signedPhotoUrls(supabase, photoKeys);

  const machines: Machine[] = machineRows.map((m) => ({
    code: m.code,
    name: m.name,
    type: m.type,
    status: m.status,
    location: m.location,
    client: (m.assigned_party_id && partyById.get(m.assigned_party_id)?.name) || "Sin asignar",
    hours: meterLabel(m.meter_reading, m.meter_unit),
    since: `desde ${formatShortDate(dayOf(m.status_since))}`,
    updated: updatedLabel(m.updated_at, m.updated_by ? memberName.get(m.updated_by) : undefined),
    photo: (m.photo_key && photoUrls.get(m.photo_key)) || "",
    specs: specsOf(m.specs),
    publicDescription: m.public_description,
    suggestedRate: m.suggested_rate_cop,
  }));

  const receivableCount = new Map<string, number>();
  for (const inv of invoices) {
    receivableCount.set(inv.clientId, (receivableCount.get(inv.clientId) ?? 0) + 1);
  }
  const clients: Client[] = parties
    .filter((p) => p.kind === "client")
    .map((p) => ({
      id: p.id,
      name: p.name,
      contact: p.contact_name ?? "",
      phone: p.phone ?? "",
      services: receivableCount.get(p.id) ?? 0,
    }));

  const payroll: PayrollEntry[] = parties
    .filter((p) => p.kind === "worker" && p.payroll_amount_cop !== null)
    .map((p) => ({
      id: p.id,
      name: p.name,
      role: p.job_title ?? "Operario",
      amount: p.payroll_amount_cop ?? 0,
    }));

  const maintenanceRecords: MaintenanceRecord[] = maintenance.map((r) => {
    const ob = r.obligation_id ? obligationById.get(r.obligation_id) : undefined;
    return {
      id: r.id,
      machineCode: machineCode.get(r.machine_id) ?? "—",
      reason: r.reason,
      startDate: r.started_on,
      estimatedDays: r.estimated_days,
      cost: ob ? paidByObligation.get(ob.id) ?? 0 : 0,
      hasInvoice: ob?.paper_support ?? false,
      status: r.finished_on ? "FINALIZADO" : "EN_CURSO",
      expenseId: ob?.id,
    };
  });

  const quotes: Quote[] = quoteRows.map((q) => ({
    id: q.id,
    machineCode: machineCode.get(q.machine_id) ?? "—",
    clientName: q.customer_name,
    hours: Number(q.hours),
    ratePerHour: q.rate_cop,
    total: Math.round(Number(q.hours) * q.rate_cop),
    date: q.quoted_on,
  }));

  return {
    me: { name: member.name, role: member.role, orgId: member.orgId },
    invoices,
    payments,
    expenses,
    machines,
    clients,
    payroll,
    maintenanceRecords,
    quotes,
  };
});
