"use client";

import { toast } from "sonner";
import { AlertTriangle, Check, Loader2, X } from "lucide-react";

/**
 * Toast negro/amarillo del sistema, con Deshacer opcional. Con Deshacer dura 8 s:
 * hay que alcanzar a leerlo y tocarlo. Deshacer no cierra el aviso: le pasa su id
 * a `onUndo`, que lo reemplaza por "Deshaciendo…" y luego por el resultado.
 */
export function showActionToast(
  message: string,
  onUndo?: (toastId: string | number) => void,
  id?: string | number
) {
  toast.custom(
    (toastId) => (
      <div className="flex items-center gap-3 rounded-lg bg-ink p-3 pl-4 text-paper shadow-float">
        <Check className="h-5 w-5 shrink-0 text-accent-500" strokeWidth={2.2} aria-hidden />
        <span role="status" className="flex-1 text-meta">{message}</span>
        {onUndo ? (
          <button
            type="button"
            onClick={() => onUndo(toastId)}
            className="min-h-12 shrink-0 rounded-md bg-paper px-4 text-meta font-semibold text-ink"
          >
            Deshacer
          </button>
        ) : null}
      </div>
    ),
    { id, duration: onUndo ? 8000 : 4200 }
  );
}

/** "Guardando…" mientras la base responde. Se reemplaza por el resultado (mismo id). */
export function showSavingToast(id: string | number, message = "Guardando…") {
  toast.custom(
    () => (
      <div className="flex items-center gap-3 rounded-lg bg-ink p-3 pl-4 text-paper shadow-float">
        <Loader2 className="h-5 w-5 shrink-0 animate-spin text-paper" strokeWidth={2.2} aria-hidden />
        <span role="status" className="flex-1 text-meta">{message}</span>
      </div>
    ),
    { id, duration: Infinity }
  );
}

/**
 * No se pudo guardar: el motivo y "Reintentar". No se cierra solo: hay que verlo. Se puede
 * cerrar: en el celular tapa "Guardar", y "Reintentar" manda lo de antes, no lo corregido.
 */
export function showErrorToast(id: string | number, message: string, onRetry?: () => void) {
  toast.custom(
    (toastId) => (
      <div className="flex items-center gap-3 rounded-lg bg-ink p-3 pl-4 text-paper shadow-float">
        <AlertTriangle className="h-5 w-5 shrink-0 text-accent-500" strokeWidth={2.2} aria-hidden />
        <span role="alert" className="flex-1 text-meta">
          <strong className="font-semibold">No se pudo guardar.</strong> {message}
        </span>
        {onRetry ? (
          <>
            <button
              type="button"
              onClick={() => {
                toast.dismiss(toastId);
                onRetry();
              }}
              className="min-h-12 shrink-0 rounded-md bg-paper px-4 text-meta font-semibold text-ink"
            >
              Reintentar
            </button>
            <button
              type="button"
              aria-label="Cerrar aviso"
              onClick={() => toast.dismiss(toastId)}
              className="-mr-1 flex h-12 w-12 shrink-0 items-center justify-center text-text-on-dark"
            >
              <X className="h-5 w-5" strokeWidth={2.2} aria-hidden />
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => toast.dismiss(toastId)}
            className="min-h-12 shrink-0 px-3 text-meta font-semibold text-text-on-dark"
          >
            Cerrar
          </button>
        )}
      </div>
    ),
    { id, duration: Infinity }
  );
}

/** Algo quedó a medias (la foto no subió) y hay que verlo. No se cierra solo. */
export function showNoticeToast(id: string | number, message: string, onRetry: () => void) {
  toast.custom(
    (toastId) => (
      <div className="flex items-center gap-3 rounded-lg bg-ink p-3 pl-4 text-paper shadow-float">
        <AlertTriangle className="h-5 w-5 shrink-0 text-accent-500" strokeWidth={2.2} aria-hidden />
        <span role="alert" className="flex-1 text-meta">
          {message}
        </span>
        <button type="button" onClick={() => toast.dismiss(toastId)} className="min-h-12 shrink-0 px-2 text-meta font-semibold text-text-on-dark">
          Cerrar
        </button>
        <button
          type="button"
          onClick={() => {
            toast.dismiss(toastId);
            onRetry();
          }}
          className="min-h-12 shrink-0 rounded-md bg-paper px-4 text-meta font-semibold text-ink"
        >
          Subir foto
        </button>
      </div>
    ),
    { id, duration: Infinity }
  );
}
