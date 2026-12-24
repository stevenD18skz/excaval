"use client";

import { showActionToast, showErrorToast, showNoticeToast, showSavingToast } from "@/components/layout/action-toast";
import { toast } from "sonner";
import { attachSupport, type ActionResult, type PendingSupport } from "./actions";

const SIN_CONEXION = "Sin conexión. Revisa la señal y vuelve a intentar.";

/**
 * Id de cada envío que todavía no se sabe si quedó guardado. Si se cae la señal
 * justo al responder, la persona vuelve a tocar "Guardar" con los mismos datos:
 * al repetir el id, la base reconoce el envío y no lo anota dos veces (D-054).
 */
const pendingIds = new Map<string, { id: string; at: number }>();
const REINTENTO_MS = 10 * 60_000;
const forgetId = (key: string) => {
  for (const k of pendingIds.keys()) if (k.startsWith(`${key}\n`)) pendingIds.delete(k);
};

/** Acciones en curso, por clave (p. ej. "pagar:<factura>"): un doble toque no envía dos veces. */
const inFlight = new Set<string>();

let counter = 0;

interface PerformOptions<T> {
  /** Evita envíos dobles de lo mismo, p. ej. `pagar:<factura>`. */
  key: string;
  call: () => Promise<ActionResult<T>>;
  /**
   * Se llama cuando sale bien, también si fue en un reintento. Recibe el id del
   * aviso para mostrar el resultado en ese mismo aviso (no uno nuevo encima).
   */
  onSuccess?: (data: T, toastId: string) => void;
  saving?: string;
  /** Reusa un aviso que ya está en pantalla (p. ej. el que tenía "Deshacer"). */
  toastId?: string;
}

/**
 * Ejecuta una Server Action con los estados que pide el ROADMAP: "Guardando…",
 * y si falla, "No se pudo guardar" con "Reintentar". El reintento repite la
 * misma llamada (mismo requestId): la base no la anota dos veces.
 * Devuelve true si salió bien al primer intento.
 */
export async function perform<T>({
  key,
  call,
  onSuccess,
  saving = "Guardando…",
  toastId = `accion-${++counter}`,
}: PerformOptions<T>): Promise<boolean> {
  if (inFlight.has(key)) return false;
  inFlight.add(key);
  showSavingToast(toastId, saving);

  let result: ActionResult<T>;
  try {
    result = await call();
  } catch {
    result = { ok: false, error: SIN_CONEXION };
  } finally {
    inFlight.delete(key);
  }

  if (result.ok) {
    forgetId(key);
    if (onSuccess) onSuccess(result.data, toastId);
    else toast.dismiss(toastId);
    const pending = (result.data as { pendingSupport?: PendingSupport | null } | null)?.pendingSupport;
    if (pending) {
      showNoticeToast(`${toastId}-soporte`, "Quedó guardado, pero sin la foto.", () => {
        void perform({
          key: `soporte:${pending.obligationId}`,
          call: () => attachSupport(pending.obligationId, pending.file, pending.settlementId),
          onSuccess: (_, id) => showActionToast("Foto guardada.", undefined, id),
        });
      });
    }
    return true;
  }
  showErrorToast(toastId, result.error, () => {
    void perform({ key, call, onSuccess, saving, toastId });
  });
  return false;
}

/** El id de un envío: `key` es la misma de `perform`; `content`, lo que se va a guardar. */
export function requestIdFor(key: string, content: unknown): string {
  const k = `${key}\n${JSON.stringify(content)}`;
  const known = pendingIds.get(k);
  if (known && Date.now() - known.at < REINTENTO_MS) return known.id;
  const id = crypto.randomUUID();
  pendingIds.set(k, { id, at: Date.now() });
  return id;
}

