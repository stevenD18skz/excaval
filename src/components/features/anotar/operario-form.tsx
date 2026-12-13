"use client";

import { useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { Field, FormBody, FormHeader, MoneyInput, SubmitBar, useSubmit } from "@/components/features/forms/form-kit";

/** Nuevo operario en nómina (agy §9): nombre y sueldo por quincena; lo demás opcional. */
export function OperarioForm({ onDone }: { onDone: () => void }) {
  const uid = useId();
  const actions = useExcavalActions();
  const [name, setName] = useState("");
  const [payroll, setPayroll] = useState(0);
  const [job, setJob] = useState("");
  const [phone, setPhone] = useState("");
  const { saving, tried, submit: send } = useSubmit();
  const errors = {
    name: name.trim() ? null : "Escribe el nombre del operario.",
    payroll: payroll > 0 ? null : "Escribe el sueldo por quincena.",
  };

  function submit() {
    void send(!(errors.name || errors.payroll), () =>
      actions.createParty({ kind: "worker", name, payroll, jobTitle: job, phone }, () => onDone())
    );
  }

  return (
    <>
      <FormHeader title="Nuevo operario" subtitle="Queda en la nómina quincenal." />
      <FormBody>
        <Field label="Nombre completo" htmlFor={`${uid}-n`} error={tried ? errors.name : null}>
          <Input id={`${uid}-n`} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej: Juan Muñoz" autoFocus />
        </Field>
        <Field label="Sueldo por quincena" htmlFor={`${uid}-s`} error={tried ? errors.payroll : null}>
          <MoneyInput id={`${uid}-s`} value={payroll} onChange={setPayroll} />
        </Field>
        <Field label="Cargo o máquina" optional htmlFor={`${uid}-c`}>
          <Input id={`${uid}-c`} value={job} onChange={(e) => setJob(e.target.value)} placeholder="Ej: Operario excavadora EX-01" />
        </Field>
        <Field label="Teléfono" optional htmlFor={`${uid}-t`}>
          <Input id={`${uid}-t`} inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Ej: 314 552 8890" />
        </Field>
      </FormBody>
      <SubmitBar saving={saving} label="Guardar operario" onClick={submit} />
    </>
  );
}
