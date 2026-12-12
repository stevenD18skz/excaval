"use client";

import { toast } from "sonner";
import { Check } from "lucide-react";

/** Toast negro/amarillo del sistema, con Deshacer opcional. Con Deshacer dura 8 s: hay que alcanzar a leerlo y tocarlo. */
export function showActionToast(message: string, onUndo?: () => void) {
  toast.custom(
    (id) => (
      <div className="flex items-center gap-3 border-l-[5px] border-accent-500 bg-ink p-3 text-paper shadow-[0_12px_30px_rgba(20,20,20,.3)]">
        <Check className="h-5 w-5 shrink-0 text-accent-500" strokeWidth={2.2} aria-hidden />
        <span role="status" className="flex-1 text-meta">{message}</span>
        {onUndo ? (
          <button
            type="button"
            onClick={() => {
              onUndo();
              toast.dismiss(id);
            }}
            className="min-h-12 shrink-0 border border-accent-500 px-4 text-meta font-semibold text-accent-500"
          >
            Deshacer
          </button>
        ) : null}
      </div>
    ),
    { duration: onUndo ? 8000 : 4200 }
  );
}
