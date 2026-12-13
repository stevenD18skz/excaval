"use client";

import { useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { Field, FormBody, FormHeader, SubmitBar, useSubmit } from "@/components/features/forms/form-kit";

/** "＋ Nuevo cliente" desde Cobros → Clientes, sin tener que empezar una factura (agy §9). */
export function NuevoClienteForm({ onDone }: { onDone: () => void }) {
  const uid = useId();
  const actions = useExcavalActions();
  const { saving, tried, submit: send } = useSubmit();
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [phone, setPhone] = useState("");
  const [taxId, setTaxId] = useState("");
  const errors = {
    name: name.trim() ? null : "Escribe el nombre del cliente.",
    phone: !phone || phone.replace(/\D/g, "").length === 10 ? null : "Escribe un número de 10 dígitos.",
  };

  function submit() {
    void send(!errors.name && !errors.phone, () =>
      actions.createParty({ kind: "client", name, contact, phone, taxId }, () => onDone())
    );
  }

  return (
    <>
      <FormHeader title="Nuevo cliente" />
      <FormBody>
        <Field label="Nombre o empresa" htmlFor={`${uid}-n`} error={tried ? errors.name : null}>
          <Input id={`${uid}-n`} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej: Constructora Andina" autoFocus />
        </Field>
        <Field label="Persona de contacto" optional htmlFor={`${uid}-c`}>
          <Input id={`${uid}-c`} value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Ej: Carlos Gómez" />
        </Field>
        <Field label="Teléfono / WhatsApp" optional htmlFor={`${uid}-t`} error={tried ? errors.phone : null}>
          <Input id={`${uid}-t`} inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Ej: 314 552 8890" />
        </Field>
        <Field label="NIT o cédula" optional htmlFor={`${uid}-d`}>
          <Input id={`${uid}-d`} value={taxId} onChange={(e) => setTaxId(e.target.value)} />
        </Field>
      </FormBody>
      <SubmitBar label="Guardar cliente" saving={saving} onClick={submit} />
    </>
  );
}
