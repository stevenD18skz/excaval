"use server";

import { refresh } from "next/cache";
import { getMember } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import { EXPENSE_CAT_META, type ExpenseCat, type Frequency, type MachineStatus, type PaymentMethod } from "./types";

/**
 * Escrituras del panel. Cada una valida la sesión, llama una función de la base
 * (que revisa el rol, bloquea, escribe y audita en una transacción) y refresca la
 * pantalla. Los `requestId` los genera el navegador una vez por intento: si la
 * red falla y se reintenta, la base no anota dos veces (DATOS.md §4).
 */

export type ActionResult<T = null> = { ok: true; data: T } | { ok: false; error: string };

type Supabase = Awaited<ReturnType<typeof createClient>>;

const SIN_SESION = "Tu sesión se cerró. Vuelve a entrar para guardar.";
const GENERICO = "No se pudo guardar. Revisa la señal y vuelve a intentar.";

const DATO_INVALIDO = "Revisa los datos: falta algo o un valor no es válido.";

/** Los mensajes que escribimos en las funciones de la base se muestran tal cual. */
function userMessage(error: { code?: string; message: string }): string {
  // Restricciones de la tabla (nombre vacío, fecha de vencimiento antes de la emisión…).
  if (error.code === "23514" || error.code === "23502" || error.code === "22P02") return DATO_INVALIDO;
  const ours =
    error.code === "P0001" ||
    (error.code === "42501" && !/permission denied/i.test(error.message));
  return ours ? error.message : GENERICO;
}

async function run<T>(fn: (supabase: Supabase) => Promise<T>): Promise<ActionResult<T>> {
  const member = await getMember();
  if (member === null || member === "sin-empresa") return { ok: false, error: SIN_SESION };
  const supabase = await createClient();
  try {
    const data = await fn(supabase);
    refresh();
    return { ok: true, data };
  } catch (err) {
    if (err instanceof ActionError) return { ok: false, error: err.message };
    console.error("[excaval] acción falló", err);
    return { ok: false, error: GENERICO };
  }
}

class ActionError extends Error {}

/** Foto o PDF ya subido por el navegador al bucket `soportes`. */
export interface UploadedSupport {
  key: string;
  mime: string;
  size: number;
}

const SUPPORT_MIMES = new Set(["image/jpeg", "image/png", "image/webp", "image/heic", "application/pdf"]);

function assertSupport(file: UploadedSupport): UploadedSupport {
  if (
    !file ||
    typeof file.key !== "string" ||
    !/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|pdf|png|webp)$/i.test(file.key) ||
    !SUPPORT_MIMES.has(file.mime) ||
    !Number.isSafeInteger(file.size) ||
    file.size <= 0 ||
    file.size > 10 * 1024 * 1024
  ) {
    throw new ActionError("No se pudo guardar la foto. Vuelve a tomarla.");
  }
  return file;
}

const METHODS = new Set<PaymentMethod>(["transferencia", "efectivo", "otro"]);
function assertMethod(method: PaymentMethod | undefined, fallback: PaymentMethod = "efectivo"): PaymentMethod {
  if (method === undefined) return fallback;
  if (!METHODS.has(method)) throw new ActionError(GENERICO);
  return method;
}

function assertDate(value: unknown, label = "la fecha"): string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value))) {
    throw new ActionError(`Revisa ${label}.`);
  }
  return value;
}

function cleanText(value: unknown, max = 300): string {
  return String(value ?? "").trim().slice(0, max);
}

/** Cuelga un soporte de una cuenta (y del pago, si se da). Idempotente por la ruta del archivo. */
async function attach(
  supabase: Supabase,
  obligationId: string,
  file: UploadedSupport,
  settlementId?: string
): Promise<void> {
  checkId(
    await supabase.rpc("add_attachment", {
      p_obligation_id: obligationId,
      p_object_key: file.key,
      p_mime_type: file.mime,
      p_size_bytes: file.size,
      p_settlement_id: settlementId,
    })
  );
}

/** Una foto ya subida que no se pudo vincular a su movimiento: con esto se reintenta (`attachSupport`). */
export interface PendingSupport {
  obligationId: string;
  file: UploadedSupport;
  settlementId?: string;
}

/**
 * El movimiento ya quedó guardado: si la foto no se pudo vincular, no se dice
 * "No se pudo guardar" (se anotaría dos veces). Se avisa aparte, con "Reintentar".
 */
async function tryAttach(supabase: Supabase, obligationId: string, file: UploadedSupport, settlementId?: string): Promise<PendingSupport | null> {
  try {
    await attach(supabase, obligationId, file, settlementId);
    return null;
  } catch (err) {
    console.error("[excaval] movimiento guardado sin su soporte", err);
    return { obligationId, file, settlementId };
  }
}

/** Lanza un error con mensaje para el usuario si la llamada a la base falló. */
function check<T>(result: { data: T; error: { code?: string; message: string } | null }): T {
  if (result.error) {
    if (userMessage(result.error) === GENERICO) console.error("[excaval] base:", result.error);
    throw new ActionError(userMessage(result.error));
  }
  return result.data;
}

/** Como `check`, para las funciones que devuelven el id de lo que crearon. */
function checkId(result: { data: string | null; error: { code?: string; message: string } | null }): string {
  const id = check(result);
  if (!id) throw new ActionError(GENERICO);
  return id;
}

function isUuid(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f-]{36}$/i.test(value);
}

function assertUuid(value: unknown): string {
  if (!isUuid(value)) throw new ActionError(GENERICO);
  return value;
}

function assertAmount(value: unknown): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value <= 0) {
    throw new ActionError("Escribe un valor mayor que cero.");
  }
  return value;
}

async function machineIdByCode(supabase: Supabase, code: string): Promise<string> {
  const { data } = await supabase.from("machines").select("id").eq("code", code).maybeSingle();
  if (!data) throw new ActionError("No encontramos esa máquina.");
  return data.id;
}

async function settlementAmount(supabase: Supabase, id: string): Promise<number> {
  const { data } = await supabase.from("settlements").select("amount_cop").eq("id", id).single();
  return data?.amount_cop ?? 0;
}

// ── Cobros ────────────────────────────────────────────────────────────────

/** "Ya pagó todo": anota un pago por lo que falte. */
export async function settleInvoiceInFull(
  invoiceId: string,
  requestId: string
): Promise<ActionResult<{ paymentId: string; amount: number }>> {
  return run(async (supabase) => {
    const paymentId = checkId(
      await supabase.rpc("settle_in_full", {
        p_obligation_id: assertUuid(invoiceId),
        p_request_id: assertUuid(requestId),
      })
    );
    return { paymentId, amount: await settlementAmount(supabase, paymentId) };
  });
}

/** "Deshacer" un pago o abono: se anota un movimiento contrario. */
export async function undoPayment(paymentId: string): Promise<ActionResult> {
  return run(async (supabase) => {
    check(await supabase.rpc("reverse_settlement", { p_settlement_id: assertUuid(paymentId) }));
    return null;
  });
}

// ── Gastos y nómina ───────────────────────────────────────────────────────

export interface NewExpenseInput {
  cat: ExpenseCat; // SUELDO no: la nómina se paga con payPayroll
  desc: string; // si queda vacío y hay foto, se usa el nombre de la categoría
  amount: number;
  machine: string; // código de máquina o "—"
  photo: boolean;
  method?: PaymentMethod;
  date?: string; // YYYY-MM-DD; por defecto hoy
  support?: UploadedSupport | null;
}

const EXPENSE_CATS = new Set<string>(Object.keys(EXPENSE_CAT_META).filter((c) => c !== "SUELDO"));

export async function createExpense(
  input: NewExpenseInput,
  requestId: string
): Promise<ActionResult<{ expenseId: string; amount: number; pendingSupport?: PendingSupport | null }>> {
  return run(async (supabase) => {
    if (!EXPENSE_CATS.has(input.cat)) throw new ActionError("Elige en qué se gastó.");
    const support = input.support ? assertSupport(input.support) : null;
    const desc =
      String(input.desc ?? "").trim().slice(0, 300) || (support ? EXPENSE_CAT_META[input.cat].label : "");
    if (!desc) throw new ActionError("Sube la foto del recibo o escribe qué se compró.");
    const machineId =
      input.machine && input.machine !== "—" ? await machineIdByCode(supabase, input.machine) : undefined;
    const expenseId = checkId(
      await supabase.rpc("create_expense", {
        p_category: input.cat,
        p_concept: desc,
        p_amount_cop: assertAmount(input.amount),
        p_request_id: assertUuid(requestId),
        p_machine_id: machineId,
        // Con foto, la bandera la pone add_attachment: si la foto falla, sigue "Sin foto" y se puede volver a subir.
        p_paper_support: !support && Boolean(input.photo),
        p_method: assertMethod(input.method),
        p_occurred_on: input.date ? assertDate(input.date) : undefined,
      })
    );
    const pendingSupport = support ? await tryAttach(supabase, expenseId, support) : null;
    return { expenseId, amount: input.amount, pendingSupport };
  });
}

/** Paga la quincena `2026-12-Q1` de un operario. */
export async function payPayroll(
  workerId: string,
  period: string,
  requestId: string
): Promise<ActionResult<{ expenseId: string }>> {
  return run(async (supabase) => {
    const match = /^(\d{4}-\d{2})-Q([12])$/.exec(period);
    if (!match) throw new ActionError("Quincena no válida.");
    const expenseId = checkId(
      await supabase.rpc("pay_payroll", {
        p_worker_id: assertUuid(workerId),
        p_period_start: `${match[1]}-${match[2] === "1" ? "01" : "16"}`,
        p_request_id: assertUuid(requestId),
      })
    );
    return { expenseId };
  });
}

/** "Deshacer" un gasto o un pago de nómina recién anotado: se anula (no se borra). */
export async function undoExpense(expenseId: string): Promise<ActionResult> {
  return run(async (supabase) => {
    check(await supabase.rpc("void_obligation", { p_obligation_id: assertUuid(expenseId) }));
    return null;
  });
}

// ── Máquinas ──────────────────────────────────────────────────────────────

const STATUSES = new Set<MachineStatus>(["WORKING", "AVAILABLE", "MAINTENANCE"]);

export async function setMachineStatus(
  code: string,
  status: MachineStatus,
  work?: { clientId: string; location: string }
): Promise<ActionResult> {
  return run(async (supabase) => {
    if (!STATUSES.has(status)) throw new ActionError(GENERICO);
    const machineId = await machineIdByCode(supabase, code);
    const location = work ? cleanText(work.location, 200) : "";
    if (status === "WORKING" && work && location.length < 3) {
      throw new ActionError("Escribe dónde va a trabajar la máquina.");
    }
    check(
      await supabase.rpc("set_machine_status", {
        p_machine_id: machineId,
        p_status: status,
        p_party_id: status === "WORKING" && work ? assertUuid(work.clientId) : undefined,
        // Disponible = vuelve al patio (agy: "cliente Sin asignar, ubicación Patio EXCAVAL").
        p_location: status === "AVAILABLE" ? "Patio EXCAVAL" : location || undefined,
      })
    );
    return null;
  });
}

/** Guarda la foto ya subida al bucket `maquinas` y borra la anterior. */
export async function setMachinePhoto(code: string, photoKey: string): Promise<ActionResult> {
  return run(async (supabase) => {
    const machineId = await machineIdByCode(supabase, code);
    const oldKey = check(
      await supabase.rpc("set_machine_photo", { p_machine_id: machineId, p_photo_key: photoKey })
    );
    if (oldKey && oldKey !== photoKey) {
      // Si falla, queda un archivo huérfano: no afecta lo que ve el usuario.
      await supabase.storage.from("maquinas").remove([oldKey]);
    }
    return null;
  });
}

export interface NewMaintenanceInput {
  machineCode: string;
  reason: string;
  estimatedDays: number;
  cost: number;
  hasInvoice: boolean;
  support?: UploadedSupport | null;
}

export async function startMaintenance(
  input: NewMaintenanceInput,
  requestId: string
): Promise<ActionResult<{ pendingSupport: PendingSupport | null }>> {
  return run(async (supabase) => {
    const reason = String(input.reason ?? "").trim().slice(0, 300);
    if (!reason) throw new ActionError("Escribe qué le van a hacer.");
    const days = Math.round(Number(input.estimatedDays));
    if (!Number.isFinite(days) || days < 1 || days > 365) {
      throw new ActionError("Los días estimados van de 1 a 365.");
    }
    const cost = Number(input.cost);
    if (!Number.isSafeInteger(cost) || cost < 0) throw new ActionError("Revisa el costo.");
    const support = input.support ? assertSupport(input.support) : null;
    const machineId = await machineIdByCode(supabase, input.machineCode);
    const recordId = checkId(
      await supabase.rpc("start_maintenance", {
        p_machine_id: machineId,
        p_reason: reason,
        p_estimated_days: days,
        p_cost_cop: cost,
        p_paper_support: !support && Boolean(input.hasInvoice), // igual que en createExpense
        p_request_id: assertUuid(requestId),
      })
    );
    let pendingSupport: PendingSupport | null = null;
    if (support && cost > 0) {
      const { data } = await supabase
        .from("maintenance_records")
        .select("obligation_id")
        .eq("id", recordId)
        .maybeSingle();
      if (data?.obligation_id) pendingSupport = await tryAttach(supabase, data.obligation_id, support);
    }
    return { pendingSupport };
  });
}

// ── Cotizaciones ──────────────────────────────────────────────────────────

export interface NewQuoteInput {
  machineCode: string;
  clientName: string;
  hours: number;
  ratePerHour: number;
}

export async function createQuote(input: NewQuoteInput): Promise<ActionResult> {
  return run(async (supabase) => {
    const hours = Number(input.hours);
    if (!Number.isFinite(hours) || hours <= 0) throw new ActionError("Escribe las horas de trabajo.");
    const machineId = await machineIdByCode(supabase, input.machineCode);
    check(
      await supabase.rpc("create_quote", {
        p_machine_id: machineId,
        p_customer_name: String(input.clientName ?? "").trim().slice(0, 200),
        p_hours: Math.round(hours * 100) / 100,
        p_rate_cop: assertAmount(input.ratePerHour),
      })
    );
    return null;
  });
}

// ── Fase 3: cobros ────────────────────────────────────────────────────────

export interface PaymentDetails {
  date?: string; // YYYY-MM-DD; por defecto hoy
  method?: PaymentMethod;
  note?: string;
  support?: UploadedSupport | null;
}

/** "Me pagaron": abono o pago completo de una factura, con fecha, medio y comprobante. */
export async function recordInvoicePayment(
  invoiceId: string,
  amount: number,
  details: PaymentDetails,
  requestId: string
): Promise<ActionResult<{ paymentId: string; amount: number; pendingSupport?: PendingSupport | null }>> {
  return run(async (supabase) => {
    const support = details.support ? assertSupport(details.support) : null;
    const obligationId = assertUuid(invoiceId);
    const paymentId = checkId(
      await supabase.rpc("record_settlement", {
        p_obligation_id: obligationId,
        p_amount_cop: assertAmount(amount),
        p_request_id: assertUuid(requestId),
        p_note: cleanText(details.note, 500) || undefined,
        p_method: assertMethod(details.method, "transferencia"),
        p_occurred_on: details.date ? assertDate(details.date) : undefined,
      })
    );
    const pendingSupport = support ? await tryAttach(supabase, obligationId, support, paymentId) : null;
    return { paymentId, amount, pendingSupport };
  });
}

export interface NewInvoiceInput {
  clientId: string;
  concept: string;
  machine: string; // código o "—"
  amount: number;
  issuedOn: string;
  dueOn: string;
  reference: string;
  support?: UploadedSupport | null;
}

export async function createInvoice(
  input: NewInvoiceInput,
  requestId: string
): Promise<ActionResult<{ invoiceId: string; pendingSupport?: PendingSupport | null }>> {
  return run(async (supabase) => {
    const support = input.support ? assertSupport(input.support) : null;
    const concept = cleanText(input.concept);
    if (concept.length < 3) throw new ActionError("Escribe qué trabajo se hizo.");
    const machineId =
      input.machine && input.machine !== "—" ? await machineIdByCode(supabase, input.machine) : undefined;
    const invoiceId = checkId(
      await supabase.rpc("create_receivable", {
        p_party_id: assertUuid(input.clientId),
        p_concept: concept,
        p_amount_cop: assertAmount(input.amount),
        p_issued_on: assertDate(input.issuedOn, "la fecha de la factura"),
        p_due_on: assertDate(input.dueOn, "cuándo vence"),
        p_reference: cleanText(input.reference, 40) || undefined,
        p_machine_id: machineId,
        p_paper_support: false, // la pone add_attachment, igual que en createExpense
        p_request_id: assertUuid(requestId),
      })
    );
    const pendingSupport = support ? await tryAttach(supabase, invoiceId, support) : null;
    return { invoiceId, pendingSupport };
  });
}

// ── Fase 3: pagos ─────────────────────────────────────────────────────────

const FREQUENCIES = new Set<Frequency>(["biweekly", "monthly", "yearly"]);

export interface NewPayableInput {
  cat: ExpenseCat;
  concept: string; // vacío: se usa la categoría (y la placa)
  amount: number;
  dueOn: string;
  partyId: string | null;
  machine: string; // código o "—"
  reference: string;
  frequency: Frequency | null;
  support?: UploadedSupport | null;
}

/** "Algo por pagar": una vez o una serie que se repite (D-008). */
export async function createPayable(
  input: NewPayableInput,
  requestId: string
): Promise<ActionResult<{ obligationId: string; pendingSupport?: PendingSupport | null }>> {
  return run(async (supabase) => {
    if (!EXPENSE_CATS.has(input.cat)) throw new ActionError("Elige una categoría.");
    if (input.frequency !== null && !FREQUENCIES.has(input.frequency)) throw new ActionError(GENERICO);
    const support = input.support ? assertSupport(input.support) : null;
    const machine = input.machine && input.machine !== "—" ? input.machine : null;
    const concept =
      cleanText(input.concept) ||
      (machine ? `${EXPENSE_CAT_META[input.cat].label} · ${machine}` : EXPENSE_CAT_META[input.cat].label);
    const obligationId = checkId(
      await supabase.rpc("create_payable", {
        p_category: input.cat,
        p_concept: concept,
        p_amount_cop: assertAmount(input.amount),
        p_due_on: assertDate(input.dueOn, "cuándo vence"),
        p_request_id: assertUuid(requestId),
        p_party_id: input.partyId ? assertUuid(input.partyId) : undefined,
        p_machine_id: machine ? await machineIdByCode(supabase, machine) : undefined,
        p_reference: cleanText(input.reference, 40) || undefined,
        p_frequency: input.frequency ?? undefined,
      })
    );
    const pendingSupport = support ? await tryAttach(supabase, obligationId, support) : null;
    return { obligationId, pendingSupport };
  });
}

/** "Ya pagué": pago total o parcial de algo por pagar, con comprobante. */
export async function payPayable(
  obligationId: string,
  amount: number,
  details: PaymentDetails,
  requestId: string
): Promise<ActionResult<{ paymentId: string; amount: number; pendingSupport?: PendingSupport | null }>> {
  return run(async (supabase) => {
    const support = details.support ? assertSupport(details.support) : null;
    const id = assertUuid(obligationId);
    const paymentId = checkId(
      await supabase.rpc("record_settlement", {
        p_obligation_id: id,
        p_amount_cop: assertAmount(amount),
        p_request_id: assertUuid(requestId),
        p_note: cleanText(details.note, 500) || undefined,
        p_method: assertMethod(details.method, "transferencia"),
        p_occurred_on: details.date ? assertDate(details.date) : undefined,
      })
    );
    const pendingSupport = support ? await tryAttach(supabase, id, support, paymentId) : null;
    return { paymentId, amount, pendingSupport };
  });
}

/** Subir el soporte que faltaba ("Sin soporte" → con foto). */
export async function attachSupport(obligationId: string, support: UploadedSupport, settlementId?: string): Promise<ActionResult> {
  return run(async (supabase) => {
    await attach(supabase, assertUuid(obligationId), assertSupport(support), settlementId ? assertUuid(settlementId) : undefined);
    return null;
  });
}

/** URL temporal (10 min) para ver un soporte. Solo la consigue quien puede leerlo (RLS). */
export async function supportUrl(attachmentId: string): Promise<ActionResult<{ url: string }>> {
  const member = await getMember();
  if (member === null || member === "sin-empresa") return { ok: false, error: SIN_SESION };
  const supabase = await createClient();
  const { data } = await supabase
    .from("attachments")
    .select("object_key")
    .eq("id", assertUuidSafe(attachmentId))
    .maybeSingle();
  if (!data) return { ok: false, error: "No encontramos ese soporte." };
  const { data: signed } = await supabase.storage.from("soportes").createSignedUrl(data.object_key, 600);
  if (!signed?.signedUrl) return { ok: false, error: "No se pudo abrir el soporte. Intenta de nuevo." };
  return { ok: true, data: { url: signed.signedUrl } };
}

function assertUuidSafe(value: unknown): string {
  return isUuid(value) ? value : "00000000-0000-0000-0000-000000000000";
}

// ── Fase 3: aprobaciones (D-014) ──────────────────────────────────────────

export async function approveObligation(obligationId: string): Promise<ActionResult> {
  return run(async (supabase) => {
    check(await supabase.rpc("approve_obligation", { p_obligation_id: assertUuid(obligationId) }));
    return null;
  });
}

export async function rejectObligation(obligationId: string, reason: string): Promise<ActionResult> {
  return run(async (supabase) => {
    const why = cleanText(reason, 300);
    if (!why) throw new ActionError("Escribe por qué no se aprueba.");
    check(await supabase.rpc("reject_obligation", { p_obligation_id: assertUuid(obligationId), p_reason: why }));
    return null;
  });
}

export async function reviewSettlement(settlementId: string): Promise<ActionResult> {
  return run(async (supabase) => {
    check(await supabase.rpc("review_settlement", { p_settlement_id: assertUuid(settlementId) }));
    return null;
  });
}

/** Un socio anula un pago (queda un movimiento contrario con el motivo). */
export async function voidPayment(settlementId: string, reason: string): Promise<ActionResult> {
  return run(async (supabase) => {
    const why = cleanText(reason, 300);
    if (!why) throw new ActionError("Escribe por qué se anula.");
    check(
      await supabase.rpc("reverse_settlement", { p_settlement_id: assertUuid(settlementId), p_reason: why })
    );
    return null;
  });
}

export async function stopRecurrence(recurrenceId: string): Promise<ActionResult> {
  return run(async (supabase) => {
    check(await supabase.rpc("stop_recurrence", { p_recurrence_id: assertUuid(recurrenceId) }));
    return null;
  });
}

/** "Pagar quincena": a todos los operarios que faltan. Devuelve cuántos se pagaron. */
export async function payPayrollAll(
  period: string,
  requestId: string
): Promise<ActionResult<{ count: number }>> {
  return run(async (supabase) => {
    const match = /^(\d{4}-\d{2})-Q([12])$/.exec(period);
    if (!match) throw new ActionError("Quincena no válida.");
    const { data, error } = await supabase.rpc("pay_payroll_period", {
      p_period_start: `${match[1]}-${match[2] === "1" ? "01" : "16"}`,
      p_request_id: assertUuid(requestId),
    });
    check({ data, error });
    return { count: data ?? 0 };
  });
}

// ── Fase 3: personas ──────────────────────────────────────────────────────

export interface NewPartyInput {
  kind: "client" | "supplier" | "worker";
  name: string;
  phone?: string;
  contact?: string;
  taxId?: string;
  jobTitle?: string;
  payroll?: number;
}

export async function createParty(input: NewPartyInput): Promise<ActionResult<{ id: string; name: string }>> {
  return run(async (supabase) => {
    if (!["client", "supplier", "worker"].includes(input.kind)) throw new ActionError(GENERICO);
    const name = cleanText(input.name, 120);
    if (!name) throw new ActionError("Escribe el nombre.");
    const phone = cleanText(input.phone, 20).replace(/[^\d+ ]/g, "");
    if (phone && phone.replace(/\D/g, "").length < 7) throw new ActionError("Revisa el teléfono.");
    if (input.kind === "worker" && !(Number.isSafeInteger(input.payroll) && (input.payroll ?? 0) > 0)) {
      throw new ActionError("Escribe el sueldo por quincena.");
    }
    // Evita duplicados obvios (mismo nombre, mismo tipo).
    const { data: same } = await supabase
      .from("parties")
      .select("id")
      .eq("kind", input.kind)
      .eq("active", true)
      .ilike("name", name.replace(/[%_]/g, ""))
      .limit(1);
    if (same && same.length > 0) throw new ActionError(`Ya existe ${name}. Búscalo en la lista.`);
    const id = checkId(
      await supabase.rpc("create_party", {
        p_kind: input.kind,
        p_name: name,
        p_phone: phone || undefined,
        p_contact_name: cleanText(input.contact, 120) || undefined,
        p_tax_id: cleanText(input.taxId, 30) || undefined,
        p_job_title: cleanText(input.jobTitle, 120) || undefined,
        p_payroll_amount_cop: input.kind === "worker" ? input.payroll : undefined,
      })
    );
    return { id, name };
  });
}

export async function updatePartyContact(
  partyId: string,
  name: string,
  phone: string,
  contact: string
): Promise<ActionResult> {
  return run(async (supabase) => {
    const clean = cleanText(phone, 20).replace(/[^\d+ ]/g, "");
    if (clean && clean.replace(/\D/g, "").length < 7) throw new ActionError("Revisa el teléfono.");
    check(
      await supabase.rpc("update_party", {
        p_party_id: assertUuid(partyId),
        p_name: cleanText(name, 120),
        p_phone: clean || undefined,
        p_contact_name: cleanText(contact, 120) || undefined,
      })
    );
    return null;
  });
}

// ── Fase 4: avisos en el celular y registro de cobros ─────────────────────

/** Llave pública para suscribir el navegador a los avisos (no es secreta). */
export async function pushPublicKey(): Promise<ActionResult<{ key: string }>> {
  const member = await getMember();
  if (member === null || member === "sin-empresa") return { ok: false, error: SIN_SESION };
  const supabase = await createClient();
  const { data } = await supabase.rpc("push_public_key");
  if (!data) return { ok: false, error: "Los avisos todavía no están listos. Intenta más tarde." };
  return { ok: true, data: { key: data } };
}

export interface PushSubscriptionInput {
  endpoint: string;
  p256dh: string;
  auth: string;
  userAgent?: string;
}

/** Guarda este celular para recibir avisos y manda uno de prueba. */
export async function savePushSubscription(input: PushSubscriptionInput): Promise<ActionResult> {
  const member = await getMember();
  if (member === null || member === "sin-empresa") return { ok: false, error: SIN_SESION };
  const supabase = await createClient();
  const saved = await supabase.rpc("save_push_subscription", {
    p_endpoint: String(input.endpoint ?? ""),
    p_p256dh: String(input.p256dh ?? ""),
    p_auth: String(input.auth ?? ""),
    p_user_agent: cleanText(input.userAgent, 300) || undefined,
  });
  if (saved.error) return { ok: false, error: userMessage(saved.error) };
  await supabase.rpc("send_test_push");
  return { ok: true, data: null };
}

export async function deletePushSubscription(endpoint: string): Promise<ActionResult> {
  const member = await getMember();
  if (member === null || member === "sin-empresa") return { ok: false, error: SIN_SESION };
  const supabase = await createClient();
  await supabase.rpc("delete_push_subscription", { p_endpoint: String(endpoint ?? "") });
  return { ok: true, data: null };
}

/** "Cobrar por WhatsApp" queda en el historial de la factura (D-015). */
export async function logCollectionAttempt(invoiceId: string): Promise<ActionResult> {
  return run(async (supabase) => {
    check(await supabase.rpc("log_collection_attempt", { p_obligation_id: assertUuid(invoiceId) }));
    return null;
  });
}

/** "Enviar aviso de prueba" desde el perfil. */
export async function sendTestPush(): Promise<ActionResult> {
  const member = await getMember();
  if (member === null || member === "sin-empresa") return { ok: false, error: SIN_SESION };
  const supabase = await createClient();
  const { error } = await supabase.rpc("send_test_push");
  if (error) return { ok: false, error: userMessage(error) };
  return { ok: true, data: null };
}

// ── Fase 4: cierre de mes ─────────────────────────────────────────────────

function monthStart(month: string): string {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new ActionError("Mes no válido.");
  return `${month}-01`;
}

/** Cerrar un mes que ya terminó (solo socios; sin pagos por revisar, D-035). */
export async function closeMonth(month: string): Promise<ActionResult> {
  return run(async (supabase) => {
    check(await supabase.rpc("close_month", { p_month_start: monthStart(month) }));
    return null;
  });
}

export async function reopenMonth(month: string, reason: string): Promise<ActionResult> {
  return run(async (supabase) => {
    const why = cleanText(reason, 300);
    if (why.length < 5) throw new ActionError("Escribe el motivo para reabrir el mes.");
    check(await supabase.rpc("reopen_month", { p_month_start: monthStart(month), p_reason: why }));
    return null;
  });
}

// ── Fase 5: horómetro, documentos, novedades y tanqueos ──────────────────

async function machineIdOrThrow(supabase: Supabase, code: string): Promise<string> {
  return machineIdByCode(supabase, cleanText(code, 20));
}

/** Lectura del horómetro (o kilometraje). No puede bajar respecto a la anterior. */
export async function recordMeterReading(
  machineCode: string,
  reading: number,
  date?: string,
  note?: string
): Promise<ActionResult> {
  return run(async (supabase) => {
    if (typeof reading !== "number" || !Number.isFinite(reading) || reading <= 0) {
      throw new ActionError("Escribe la lectura que marca el tablero.");
    }
    const machineId = await machineIdOrThrow(supabase, machineCode);
    check(
      await supabase.rpc("record_meter_reading", {
        p_machine_id: machineId,
        p_reading: Math.round(reading * 10) / 10,
        p_read_on: date ? assertDate(date) : undefined,
        p_note: cleanText(note, 200) || undefined,
      })
    );
    return null;
  });
}

const DOC_KINDS = new Set(["SOAT", "TECNOMECANICA", "POLIZA", "OTRO"]);

export async function addMachineDocument(input: {
  machineCode: string;
  kind: "SOAT" | "TECNOMECANICA" | "POLIZA" | "OTRO";
  label: string;
  expiresOn: string;
  file?: UploadedSupport | null;
}): Promise<ActionResult> {
  return run(async (supabase) => {
    if (!DOC_KINDS.has(input.kind)) throw new ActionError("Elige el tipo de documento.");
    const file = input.file ? assertSupport(input.file) : null;
    const machineId = await machineIdOrThrow(supabase, input.machineCode);
    check(
      await supabase.rpc("add_machine_document", {
        p_machine_id: machineId,
        p_kind: input.kind,
        p_expires_on: assertDate(input.expiresOn, "la fecha de vencimiento"),
        p_label: cleanText(input.label, 120) || undefined,
        p_object_key: file?.key,
        p_mime_type: file?.mime,
      })
    );
    return null;
  });
}

export async function removeMachineDocument(documentId: string): Promise<ActionResult> {
  return run(async (supabase) => {
    check(await supabase.rpc("remove_machine_document", { p_document_id: assertUuid(documentId) }));
    return null;
  });
}

/** URL temporal (10 min) de la foto de un documento o de una novedad. */
export async function machineFileUrl(
  kind: "documento" | "novedad",
  id: string
): Promise<ActionResult<{ url: string }>> {
  const member = await getMember();
  if (member === null || member === "sin-empresa") return { ok: false, error: SIN_SESION };
  const supabase = await createClient();
  const table = kind === "documento" ? "machine_documents" : "machine_incidents";
  const { data } = await supabase.from(table).select("object_key").eq("id", assertUuidSafe(id)).maybeSingle();
  if (!data?.object_key) return { ok: false, error: "No encontramos esa foto." };
  const { data: signed } = await supabase.storage.from("soportes").createSignedUrl(data.object_key, 600);
  if (!signed?.signedUrl) return { ok: false, error: "No se pudo abrir la foto. Intenta de nuevo." };
  return { ok: true, data: { url: signed.signedUrl } };
}

const INCIDENT_KINDS = new Set(["DANO", "FALLA", "ACCIDENTE", "OTRO"]);

export async function reportIncident(input: {
  machineCode: string;
  kind: "DANO" | "FALLA" | "ACCIDENTE" | "OTRO";
  description: string;
  stopped: boolean;
  file?: UploadedSupport | null;
}): Promise<ActionResult> {
  return run(async (supabase) => {
    if (!INCIDENT_KINDS.has(input.kind)) throw new ActionError("Elige qué pasó.");
    const file = input.file ? assertSupport(input.file) : null;
    const machineId = await machineIdOrThrow(supabase, input.machineCode);
    check(
      await supabase.rpc("report_incident", {
        p_machine_id: machineId,
        p_kind: input.kind,
        p_description: cleanText(input.description, 500),
        p_object_key: file?.key,
        p_mime_type: file?.mime,
        p_machine_stopped: Boolean(input.stopped),
      })
    );
    return null;
  });
}

export async function resolveIncident(incidentId: string, resolution: string): Promise<ActionResult> {
  return run(async (supabase) => {
    check(
      await supabase.rpc("resolve_incident", {
        p_incident_id: assertUuid(incidentId),
        p_resolution: cleanText(resolution, 300) || undefined,
      })
    );
    return null;
  });
}

/** Tanqueo del operario: queda "por aprobar" hasta que un socio lo confirme (D-038). */
export async function operatorFuel(
  machineCode: string,
  gallons: number,
  amount: number,
  requestId: string,
  file?: UploadedSupport | null
): Promise<ActionResult> {
  return run(async (supabase) => {
    if (typeof gallons !== "number" || !Number.isFinite(gallons) || gallons <= 0) {
      throw new ActionError("Escribe cuántos galones tanqueaste.");
    }
    const support = file ? assertSupport(file) : null;
    const machineId = await machineIdOrThrow(supabase, machineCode);
    check(
      await supabase.rpc("operator_fuel", {
        p_machine_id: machineId,
        p_gallons: Math.round(gallons * 10) / 10,
        p_amount_cop: assertAmount(amount),
        p_request_id: assertUuid(requestId),
        p_object_key: support?.key,
        p_mime_type: support?.mime,
        p_size_bytes: support?.size,
      })
    );
    return null;
  });
}
