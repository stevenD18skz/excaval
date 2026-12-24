"use client";

import { showActionToast, showErrorToast, showNoticeToast, showSavingToast } from "@/components/layout/action-toast";
import { toast } from "sonner";
import { attachSupport, type ActionResult, type PendingSupport } from "./actions";

const SIN_CONEXION = "Sin conexión. Revisa la señal y vuelve a intentar.";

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

/** Un id por intento del usuario (se reutiliza si reintenta). */
export function newRequestId(): string {
  return crypto.randomUUID();
}

