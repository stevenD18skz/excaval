"use client";

import { useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { useExcavalData } from "@/lib/excaval/data-context";
import { formatMoney } from "@/lib/excaval/money";
import { MES_CERRADO, useMonthClosed } from "@/lib/excaval/use-views";
import { addDays, today } from "@/lib/excaval/dates";
import {
  DateShortcuts,
  Field,
  FormBody,
  FormHeader,
  MachinePicker,
  MoneyInput,
  PartyPicker,
  SubmitBar,
  SupportPicker,
  type PartyOption,
  type SupportState,
  useSubmit,
} from "@/components/features/forms/form-kit";

/** Nueva factura (cuenta por cobrar). */
export function FacturaForm({ onDone, clientId }: { onDone: () => void; clientId?: string }) {
  const uid = useId();
  const actions = useExcavalActions();
  const isClosed = useMonthClosed();
  const clients = useExcavalData((d) => d.clients);
  const initial = clientId ? clients.find((c) => c.id === clientId) : undefined;
  const [client, setClient] = useState<PartyOption | null>(initial ? { id: initial.id, name: initial.name } : null);
  const [concept, setConcept] = useState("");
  const [machine, setMachine] = useState("—");
  const [amount, setAmount] = useState(0);
  const [issuedOn, setIssuedOn] = useState(today());
  const [dueOn, setDueOn] = useState(addDays(today(), 30));
  const [reference, setReference] = useState("");
  const [support, setSupport] = useState<SupportState>({ file: null, uploading: false });
  const { saving, tried, submit: send } = useSubmit();

  const errors = {
    client: client ? null : "Elige el cliente.",
    concept: concept.trim().length >= 3 ? null : "Escribe qué trabajo se hizo.",
    amount: amount > 0 ? null : "Escribe el valor de la factura.",
    dueOn: dueOn >= issuedOn ? null : "El vencimiento no puede ser anterior a la fecha de la factura.",
    issuedOn: isClosed(issuedOn) ? MES_CERRADO : null,
  };
  const valid = Object.values(errors).every((e) => e === null) && !support.uploading;

  function submit() {
    void send(!(!valid || !client), () =>
      actions.createInvoice(
      {
        clientId: client!.id,
        concept,
        machine,
        amount,
        issuedOn,
        dueOn,
        reference,
        support: support.file,
      },
      client!.name,
      onDone
    )
    );
  }

  return (
    <>
      <FormHeader title="Nueva factura" subtitle="Un cobro nuevo a un cliente." />
      <FormBody>
        <Field label="Cliente" error={tried ? errors.client : null}>
          <PartyPicker
            kind="client"
            options={clients.map((c) => ({ id: c.id, name: c.name, detail: c.contact || undefined }))}
            value={client}
            onChange={setClient}
            placeholder="Buscar cliente"
          />
        </Field>

        <Field label="¿Qué trabajo se hizo?" htmlFor={`${uid}-concepto`} error={tried ? errors.concept : null}>
          <Input
            id={`${uid}-concepto`}
            value={concept}
            onChange={(e) => setConcept(e.target.value)}
            placeholder="Ej: Alquiler excavadora 120 horas en Rionegro"
          />
        </Field>

        <Field label="Máquina" optional>
          <MachinePicker value={machine} onChange={setMachine} noneLabel="Ninguna / varias" />
        </Field>

        <Field label="Valor total" htmlFor={`${uid}-monto`} error={tried ? errors.amount : null}>
          <MoneyInput id={`${uid}-monto`} value={amount} onChange={setAmount} />
        </Field>

        <Field label="Fecha de la factura" htmlFor={`${uid}-fecha`} error={errors.issuedOn}>
          <Input id={`${uid}-fecha`} type="date" value={issuedOn} onChange={(e) => setIssuedOn(e.target.value || today())} />
        </Field>

        <Field label="¿Cuándo vence?" htmlFor={`${uid}-vence`} error={tried ? errors.dueOn : null}>
          <DateShortcuts
            id={`${uid}-vence`}
            value={dueOn}
            onChange={setDueOn}
            min={issuedOn}
            shortcuts={[
              { label: "Hoy", days: 0 },
              { label: "15 días", days: 15 },
              { label: "30 días", days: 30 },
              { label: "60 días", days: 60 },
            ]}
          />
        </Field>

        <Field
          label="Número de factura"
          optional
          htmlFor={`${uid}-ref`}
          hint="El número que aparece en el papel o PDF."
        >
          <Input id={`${uid}-ref`} value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Ej: FAC-0190" />
        </Field>

        <Field label="Foto de la factura" optional>
          <SupportPicker label="Tomar foto de la factura" value={support} onChange={setSupport} />
        </Field>
      </FormBody>
      <SubmitBar saving={saving}
        label={amount > 0 ? `Guardar factura por ${formatMoney(amount)}` : "Guardar factura"}
        disabled={support.uploading}
        onClick={submit}
      />
    </>
  );
}
