"use server";

import { refresh } from "next/cache";
import { getMember } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { ExpenseCat, MachineStatus } from "./types";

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

export async function addAbono(
  invoiceId: string,
  amount: number,
  note: string | undefined,
  requestId: string
): Promise<ActionResult<{ paymentId: string; amount: number }>> {
  return run(async (supabase) => {
    const paymentId = checkId(
      await supabase.rpc("record_settlement", {
        p_obligation_id: assertUuid(invoiceId),
        p_amount_cop: assertAmount(amount),
        p_request_id: assertUuid(requestId),
        p_note: note?.slice(0, 500),
      })
    );
    return { paymentId, amount };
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
  desc: string;
  amount: number;
  machine: string; // código de máquina o "—"
  photo: boolean;
}

const EXPENSE_CATS = new Set(["REPUESTO", "REPARACION", "COMBUSTIBLE", "OTRO"]);

export async function createExpense(
  input: NewExpenseInput,
  requestId: string
): Promise<ActionResult<{ expenseId: string; amount: number }>> {
  return run(async (supabase) => {
    if (!EXPENSE_CATS.has(input.cat)) throw new ActionError("Elige en qué se gastó.");
    const desc = String(input.desc ?? "").trim().slice(0, 300);
    if (!desc) throw new ActionError("Escribe qué se compró o se pagó.");
    const machineId =
      input.machine && input.machine !== "—" ? await machineIdByCode(supabase, input.machine) : undefined;
    const expenseId = checkId(
      await supabase.rpc("create_expense", {
        p_category: input.cat,
        p_concept: desc,
        p_amount_cop: assertAmount(input.amount),
        p_request_id: assertUuid(requestId),
        p_machine_id: machineId,
        p_paper_support: Boolean(input.photo),
      })
    );
    return { expenseId, amount: input.amount };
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

export async function setMachineStatus(code: string, status: MachineStatus): Promise<ActionResult> {
  return run(async (supabase) => {
    if (!STATUSES.has(status)) throw new ActionError(GENERICO);
    const machineId = await machineIdByCode(supabase, code);
    check(await supabase.rpc("set_machine_status", { p_machine_id: machineId, p_status: status }));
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
}

export async function startMaintenance(
  input: NewMaintenanceInput,
  requestId: string
): Promise<ActionResult> {
  return run(async (supabase) => {
    const reason = String(input.reason ?? "").trim().slice(0, 300);
    if (!reason) throw new ActionError("Escribe qué le van a hacer.");
    const days = Math.round(Number(input.estimatedDays));
    if (!Number.isFinite(days) || days < 1 || days > 365) {
      throw new ActionError("Los días estimados van de 1 a 365.");
    }
    const cost = Number(input.cost);
    if (!Number.isSafeInteger(cost) || cost < 0) throw new ActionError("Revisa el costo.");
    const machineId = await machineIdByCode(supabase, input.machineCode);
    check(
      await supabase.rpc("start_maintenance", {
        p_machine_id: machineId,
        p_reason: reason,
        p_estimated_days: days,
        p_cost_cop: cost,
        p_paper_support: Boolean(input.hasInvoice),
        p_request_id: assertUuid(requestId),
      })
    );
    return null;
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
