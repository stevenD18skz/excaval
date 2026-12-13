"use client";

import { useId, useState } from "react";
import { Textarea } from "./textarea";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { Field, FormBody, FormHeader, SubmitBar, useSubmit } from "@/components/features/forms/form-kit";

/** Reabrir un mes cerrado: solo socios, con motivo (agy Fase 4 §4). */
export function ReabrirForm({ month, label, onDone }: { month: string; label: string; onDone: () => void }) {
  const uid = useId();
  const actions = useExcavalActions();
  const { saving, tried, submit } = useSubmit();
  const [reason, setReason] = useState("");
  const error = reason.trim().length >= 5 ? null : "Escribe el motivo para reabrir el mes.";

  return (
    <>
      <FormHeader
        title={`Reabrir ${label}`}
        subtitle={`Mientras esté abierto, se podrán anotar y corregir movimientos con fecha de ${label.split(" ")[0].toLowerCase()}. El motivo quedará guardado en el historial.`}
      />
      <FormBody>
        <Field label="¿Por qué necesitas reabrir este mes?" htmlFor={`${uid}-m`} error={tried ? error : null}>
          <Textarea
            id={`${uid}-m`}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Ej: faltó anotar una factura de combustible del 28"
          />
        </Field>
      </FormBody>
      <SubmitBar
        label="Confirmar reapertura"
        saving={saving}
        onClick={() => void submit(!error, () => actions.reopenMonth(month, label, reason.trim(), onDone))}
      />
    </>
  );
}
