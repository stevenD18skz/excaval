"use client";

import { useId, useState } from "react";
import { Textarea } from "./textarea";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { useExcavalData } from "@/lib/excaval/data-context";
import { formatMoney } from "@/lib/excaval/money";
import { Field, FormBody, FormHeader, SubmitBar, useSubmit } from "@/components/features/forms/form-kit";

/** Motivo obligatorio para "Rechazar" un pago previsto o "Anular" un pago hecho. */
export function ReasonForm({
  mode,
  id,
  amount,
  onDone,
}: {
  mode: "rechazar" | "anular";
  id: string;
  amount?: number;
  onDone: () => void;
}) {
  const uid = useId();
  const actions = useExcavalActions();
  const payable = useExcavalData((d) => (mode === "rechazar" ? d.payables.find((p) => p.id === id) : undefined));
  const [reason, setReason] = useState("");
  const { saving, tried, submit: send } = useSubmit();
  const error = reason.trim().length >= 3 ? null : mode === "rechazar" ? "Escribe por qué no se aprueba." : "Escribe por qué se anula.";

  function submit() {
    void send(!error, () =>
      mode === "rechazar" && payable
        ? actions.reject(payable, reason.trim(), onDone)
        : actions.voidPayment(id, amount ?? 0, reason.trim(), onDone)
    );
  }

  const title = mode === "rechazar" ? "No aprobar este pago" : "Anular este pago";
  const subtitle =
    mode === "rechazar"
      ? payable
        ? `${payable.partyName || payable.concept} · ${formatMoney(payable.amount)}. ${payable.createdBy} verá el motivo.`
        : undefined
      : `Pago de ${formatMoney(amount ?? 0)}. Queda en el historial como anulado.`;

  return (
    <>
      <FormHeader title={title} subtitle={subtitle} />
      <FormBody>
        <Field
          label={mode === "rechazar" ? "¿Por qué no se aprueba?" : "¿Por qué se anula?"}
          htmlFor={`${uid}-motivo`}
          error={tried ? error : null}
        >
          <Textarea
            id={`${uid}-motivo`}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={mode === "rechazar" ? "Ej: valor diferente al acordado" : "Ej: se anotó dos veces"}
          />
        </Field>
      </FormBody>
      <SubmitBar saving={saving} label={mode === "rechazar" ? "Confirmar rechazo" : "Confirmar anulación"} onClick={submit} />
    </>
  );
}
