"use client";

import { useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { useExcavalData } from "@/lib/excaval/data-context";
import { Field, FormBody, FormHeader, SubmitBar, useSubmit } from "@/components/features/forms/form-kit";

/** Agregar o corregir el teléfono de un cliente (para "Cobrar por WhatsApp"). */
export function TelefonoForm({ clientId, onDone }: { clientId: string; onDone: () => void }) {
  const uid = useId();
  const actions = useExcavalActions();
  const client = useExcavalData((d) => d.clients.find((c) => c.id === clientId));
  const [phone, setPhone] = useState(client?.phone ?? "");
  const [contact, setContact] = useState(client?.contact ?? "");
  const { saving, tried, submit: send } = useSubmit();
  if (!client) return null;
  const error = phone.replace(/\D/g, "").length === 10 ? null : "Escribe un número de 10 dígitos.";

  function submit() {
    void send(!(error || !client), () =>
      actions.updateContact(client!.id, client!.name, phone, contact, onDone)
    );
  }

  return (
    <>
      <FormHeader title={`Teléfono de ${client.name}`} subtitle="Para escribirle por WhatsApp." />
      <FormBody>
        <Field label="Teléfono / WhatsApp" htmlFor={`${uid}-tel`} error={tried ? error : null}>
          <Input
            id={`${uid}-tel`}
            inputMode="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Ej: 314 552 8890"
            autoFocus
          />
        </Field>
        <Field label="Persona de contacto" optional htmlFor={`${uid}-c`}>
          <Input id={`${uid}-c`} value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Ej: Carlos Gómez" />
        </Field>
      </FormBody>
      <SubmitBar saving={saving} label="Guardar teléfono" onClick={submit} />
    </>
  );
}
