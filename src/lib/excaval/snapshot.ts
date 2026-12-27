import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { fetchAll } from "@/lib/supabase/fetch-all";
import type { Member } from "@/lib/auth/dal";
import type { Tables } from "@/lib/supabase/database.types";
import type { ExcavalData } from "./data";
import { formatShortDate, today, type ISODate, type PayrollPeriod } from "./dates";
import type {
  Attachment,
  Client,
  Expense,
  ExpenseCat,
  Invoice,
  Machine,
  MachineSpec,
  MaintenanceRecord,
  MonthClosure,
  MeterReading,
  MachineDocument,
  Incident,
  DocumentKind,
  Payable,
  Payment,
  PayrollEntry,
  Quote,
  Rejection,
  ReviewItem,
  Supplier,
} from "./types";

type Supabase = Awaited<ReturnType<typeof createClient>>;

const DOC_NAME: Record<DocumentKind, string> = {
  SOAT: "SOAT",
  TECNOMECANICA: "Técnico-mecánica",
  POLIZA: "Póliza todo riesgo",
  OTRO: "Documento",
};

/** Las cuentas por cobrar no tienen categoría; las de pago siempre (regla de la tabla). */
function uiCategory(category: ExpenseCat | null): ExpenseCat {
  return category ?? "OTRO";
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

/**
 * Enlaces de las fotos de máquina. Se guardan un día: si cambiaran en cada visita, el
 * celular tendría que bajar otra vez las mismas fotos (D-056). Las claves salen de
 * `machines`, que ya pasó por RLS.
 */
async function signedPhotoUrls(supabase: Supabase, orgId: string, keys: string[]): Promise<Map<string, string>> {
  if (keys.length === 0) return new Map();
  const firmar = unstable_cache(
    async () => {
      // 2 días: el enlace guardado sigue sirviendo hasta que termina el día.
      const { data, error } = await supabase.storage.from("maquinas").createSignedUrls(keys, 2 * 86400);
      if (error) throw error;
      return data.flatMap((i) => (i.path && i.signedUrl ? [[i.path, i.signedUrl] as const] : []));
    },
    ["fotos-maquinas", orgId, today(), ...keys],
    { revalidate: 86400 }
  );
  // Sin fotos la pantalla igual sirve: se ve la silueta de la máquina.
  return new Map(await firmar().catch(() => []));
}

/**
 * Lee la empresa del usuario y la adapta a los tipos visuales. Todo pasa por RLS:
 * si la membresía no es válida, la base no devuelve nada.
 */
export const loadSnapshot = cache(async (member: Member): Promise<ExcavalData> => {
  const supabase = await createClient();

  // Cuotas de lo que se repite (D-008): se generan antes de leer las cuentas, y lo demás se
  // lee mientras tanto. Es idempotente; si falla, la pantalla carga con lo que ya existe.
  const cuotas = supabase.rpc("ensure_installments").then(({ error }) => {
    if (error) console.error("[excaval] no se pudieron generar cuotas:", error.message);
  });

  const since30 = new Date(Date.now() - 30 * 86400_000).toISOString();
  const maquinas = fetchAll<Tables<"machines">>((a, b) =>
    supabase.from("machines").select("*").order("sort_order").order("code").range(a, b)
  );
  const [
    parties,
    machineRows,
    obligations,
    settlements,
    maintenance,
    quoteRows,
    members,
    recurrences,
    attachmentRows,
    rejectedRows,
    contactRows,
    closureRows,
    readingRows,
    documentRows,
    incidentRows,
    photoUrls,
  ] = await Promise.all([
    fetchAll<Tables<"parties">>((a, b) =>
      supabase.from("parties").select("*").eq("active", true).order("name").order("id").range(a, b)
    ),
    maquinas,
    cuotas.then(() =>
      fetchAll<Tables<"obligations">>((a, b) =>
        supabase
          .from("obligations")
          .select("*")
          .is("voided_at", null)
          .order("issued_on", { ascending: false })
          .order("created_at", { ascending: false })
          .order("id")
          .range(a, b)
      )
    ),
    fetchAll<Tables<"settlements">>((a, b) =>
      supabase.from("settlements").select("*").order("occurred_on", { ascending: false }).order("id").range(a, b)
    ),
    fetchAll<Tables<"maintenance_records">>((a, b) =>
      supabase.from("maintenance_records").select("*").order("started_on", { ascending: false }).order("id").range(a, b)
    ),
    fetchAll<Tables<"quotes">>((a, b) =>
      supabase
        .from("quotes")
        .select("*")
        .order("quoted_on", { ascending: false })
        .order("created_at", { ascending: false })
        .order("id")
        .range(a, b)
    ),
    fetchAll<Pick<Tables<"memberships">, "user_id" | "display_name" | "role" | "active">>((a, b) =>
      supabase.from("memberships").select("user_id, display_name, role, active").order("user_id").range(a, b)
    ),
    fetchAll<Pick<Tables<"recurrences">, "id" | "frequency" | "active">>((a, b) =>
      supabase.from("recurrences").select("id, frequency, active").order("id").range(a, b)
    ),
    fetchAll<Pick<Tables<"attachments">, "id" | "obligation_id" | "settlement_id" | "mime_type">>((a, b) =>
      supabase.from("attachments").select("id, obligation_id, settlement_id, mime_type").order("id").range(a, b)
    ),
    fetchAll<Tables<"obligations">>((a, b) =>
      supabase
        .from("obligations")
        .select("*")
        .eq("rejected", true)
        .gte("voided_at", since30)
        .order("voided_at", { ascending: false })
        .order("id")
        .range(a, b)
    ),
    fetchAll<Tables<"collection_attempts">>((a, b) =>
      supabase.from("collection_attempts").select("*").order("created_at", { ascending: false }).order("id").range(a, b)
    ),
    fetchAll<Tables<"monthly_closures">>((a, b) =>
      supabase.from("monthly_closures").select("*").order("month_start", { ascending: false }).range(a, b)
    ),
    fetchAll<Tables<"meter_readings">>((a, b) =>
      supabase.from("meter_readings").select("*").order("read_on", { ascending: false }).order("id").range(a, b)
    ),
    fetchAll<Tables<"machine_documents">>((a, b) =>
      supabase.from("machine_documents").select("*").order("expires_on").order("id").range(a, b)
    ),
    fetchAll<Tables<"machine_incidents">>((a, b) =>
      supabase.from("machine_incidents").select("*").order("created_at", { ascending: false }).order("id").range(a, b)
    ),
    maquinas.then((rows) => signedPhotoUrls(supabase, member.orgId, rows.flatMap((m) => (m.photo_key ? [m.photo_key] : [])))),
  ]);

  const memberName = new Map(members.map((m) => [m.user_id, m.display_name]));
  const who = (id: string | null | undefined) => (id && memberName.get(id)) || "Alguien";
  const partyById = new Map(parties.map((p) => [p.id, p]));
  const machineCode = new Map(machineRows.map((m) => [m.id, m.code]));
  const obligationById = new Map(obligations.map((o) => [o.id, o]));
  const frequencyOf = new Map(recurrences.map((r) => [r.id, r.frequency]));
  const code = (id: string | null) => (id && machineCode.get(id)) || "—";
  const partyName = (id: string | null) => (id && partyById.get(id)?.name) || "";

  // Movimientos vigentes: sin los reversos ni los movimientos que se reversaron.
  const reversed = new Set(settlements.flatMap((s) => (s.reverses_id ? [s.reverses_id] : [])));
  const live = settlements.filter((s) => !s.reverses_id && !reversed.has(s.id));
  const paidByObligation = new Map<string, number>();
  for (const s of live) {
    paidByObligation.set(s.obligation_id, (paidByObligation.get(s.obligation_id) ?? 0) + s.amount_cop);
  }

  const contactsByInvoice = new Map<string, Invoice["contacts"]>();
  for (const c of contactRows) {
    const list = contactsByInvoice.get(c.obligation_id) ?? [];
    if (list.length < 5) list.push({ at: c.created_at, by: who(c.user_id), byMe: c.user_id === member.userId });
    contactsByInvoice.set(c.obligation_id, list);
  }

  const invoices: Invoice[] = obligations
    .filter((o) => o.direction === "receivable")
    .map((o) => ({
      contacts: contactsByInvoice.get(o.id) ?? [],
      id: o.id,
      reference: o.reference ?? "sin número",
      clientId: o.party_id ?? "",
      machineCode: code(o.machine_id),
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

  // Salidas: cada pago hecho, con la fecha del pago (base caja, D-005).
  const expenses: Expense[] = live.flatMap((s) => {
    const o = obligationById.get(s.obligation_id);
    if (!o || o.direction !== "payable") return [];
    return [
      {
        id: s.id,
        obligationId: o.id,
        cat: uiCategory(o.category),
        desc: o.concept,
        amount: s.amount_cop,
        date: s.occurred_on,
        machine: code(o.machine_id),
        photo: o.paper_support,
        payrollId: o.payroll_period && o.party_id ? o.party_id : undefined,
        payrollPeriod: payrollPeriodOf(o.payroll_period),
        needsReview: s.needs_review && !s.reviewed_at,
        recordedBy: who(s.recorded_by),
        partyId: o.party_id,
        partyName: partyName(o.party_id) || undefined,
        recurrenceId: o.recurrence_id,
      },
    ];
  });

  // Por pagar: cuentas de pago con saldo. Los gastos de contado nacen pagados.
  const payables: Payable[] = obligations
    .filter((o) => o.direction === "payable")
    .map((o) => ({ o, paid: paidByObligation.get(o.id) ?? 0 }))
    .filter(({ o, paid }) => o.amount_cop - paid > 0)
    .map(({ o, paid }) => ({
      id: o.id,
      partyId: o.party_id,
      partyName: partyName(o.party_id),
      cat: uiCategory(o.category),
      concept: o.concept,
      machineCode: code(o.machine_id),
      amount: o.amount_cop,
      paid,
      remaining: o.amount_cop - paid,
      issuedOn: o.issued_on,
      dueOn: o.due_on,
      reference: o.reference,
      photo: o.paper_support,
      frequency: o.recurrence_id ? (frequencyOf.get(o.recurrence_id) ?? null) : null,
      recurrenceId: o.recurrence_id,
      awaitingApproval: o.needs_approval && !o.approved_at,
      createdBy: who(o.created_by),
      createdByMe: o.created_by === member.userId,
      approvedBy: o.needs_approval && o.approved_by ? who(o.approved_by) : null,
    }))
    .sort((a, b) => a.dueOn.localeCompare(b.dueOn));

  const reviews: ReviewItem[] =
    member.role === "owner"
      ? live
          .filter((s) => s.needs_review && !s.reviewed_at && obligationById.has(s.obligation_id))
          .map((s) => {
            const o = obligationById.get(s.obligation_id)!;
            return {
              settlementId: s.id,
              obligationId: o.id,
              cat: uiCategory(o.category),
              concept: o.concept,
              partyName: partyName(o.party_id),
              amount: s.amount_cop,
              date: s.occurred_on,
              recordedBy: who(s.recorded_by),
              photo: o.paper_support,
            };
          })
      : [];

  const rejections: Rejection[] = rejectedRows
    .filter((o) => member.role === "owner" || o.created_by === member.userId)
    // Una serie rechazada anula varias cuotas: se muestra una sola vez.
    .filter((o, i, all) => !o.recurrence_id || all.findIndex((x) => x.recurrence_id === o.recurrence_id) === i)
    .map((o) => ({
      id: o.id,
      cat: uiCategory(o.category),
      concept: o.concept,
      partyId: o.party_id,
      partyName: partyName(o.party_id),
      machineCode: code(o.machine_id),
      amount: o.amount_cop,
      dueOn: o.due_on,
      reason: o.void_reason ?? "",
      rejectedBy: who(o.voided_by),
      rejectedAt: o.voided_at ?? "",
      frequency: o.recurrence_id ? (frequencyOf.get(o.recurrence_id) ?? null) : null,
    }));

  const machines: Machine[] = machineRows.map((m) => ({
    code: m.code,
    name: m.name,
    type: m.type,
    status: m.status,
    location: m.location,
    client: (m.assigned_party_id && partyById.get(m.assigned_party_id)?.name) || "Sin asignar",
    hours: meterLabel(m.meter_reading, m.meter_unit),
    meterReading: m.meter_reading === null ? null : Number(m.meter_reading),
    meterUnit: m.meter_unit === "km" ? "km" : "h",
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

  const suppliers: Supplier[] = parties
    .filter((p) => p.kind === "supplier" || p.kind === "other")
    .map((p) => ({ id: p.id, name: p.name, phone: p.phone ?? "" }));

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

  // Los soportes de un pago se cuelgan de su cuenta: así "Ver soporte" los encuentra.
  const settlementObligation = new Map(settlements.map((s) => [s.id, s.obligation_id]));
  const attachments: Attachment[] = attachmentRows.flatMap((a) => {
    const obligationId = a.obligation_id ?? (a.settlement_id && settlementObligation.get(a.settlement_id));
    return obligationId ? [{ id: a.id, obligationId, mime: a.mime_type }] : [];
  });

  return {
    me: { name: member.name, role: member.role, orgId: member.orgId, userId: member.userId },
    invoices,
    payments,
    expenses,
    machines,
    clients,
    payroll,
    maintenanceRecords,
    quotes,
    payables,
    reviews,
    rejections,
    suppliers,
    members:
      member.role === "owner"
        ? members.map((m) => ({ name: m.display_name, role: m.role, active: m.active }))
        : [],
    attachments,
    readings: readingRows.map(
      (r): MeterReading => ({
        machineCode: machineCode.get(r.machine_id) ?? "—",
        reading: Number(r.reading),
        date: r.read_on,
        by: who(r.recorded_by),
      })
    ),
    documents: documentRows.map(
      (d): MachineDocument => ({
        id: d.id,
        machineCode: machineCode.get(d.machine_id) ?? "—",
        kind: d.kind as DocumentKind,
        name: d.kind === "OTRO" ? (d.label ?? "Documento") : DOC_NAME[d.kind as DocumentKind],
        label: d.label,
        expiresOn: d.expires_on,
        hasFile: Boolean(d.object_key),
        isPdf: d.mime_type === "application/pdf",
        replaced: Boolean(d.replaced_at),
      })
    ),
    incidents: incidentRows.map(
      (i): Incident => ({
        id: i.id,
        machineCode: machineCode.get(i.machine_id) ?? "—",
        kind: i.kind,
        description: i.description,
        at: i.created_at,
        by: who(i.reported_by),
        stopped: i.machine_stopped,
        resolved: Boolean(i.resolved_at),
        hasPhoto: Boolean(i.object_key),
      })
    ),
    closures: closureRows.map(
      (c): MonthClosure => ({
        month: c.month_start.slice(0, 7),
        closedBy: who(c.closed_by),
        closedAt: c.closed_at,
        reopenedBy: c.reopened_by ? who(c.reopened_by) : null,
        reopenedAt: c.reopened_at,
        reopenReason: c.reopen_reason,
      })
    ),
  };
});
