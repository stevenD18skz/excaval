"use client";

import { useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { MES_CERRADO, useMonthClosed } from "@/lib/excaval/use-views";
import { useExcavalData } from "@/lib/excaval/data-context";
import { formatMoney } from "@/lib/excaval/money";
import { addDays, today } from "@/lib/excaval/dates";
import { PAYABLE_CATS, type ExpenseCat, type Frequency } from "@/lib/excaval/types";
import {
  CategoryGrid,
  ChoiceGrid,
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

export interface PorPagarPrefill {
  cat: ExpenseCat;
  concept: string;
  amount: number;
  partyId: string | null;
  partyName: string;
  machine: string;
  dueOn: string;
  frequency: Frequency | null;
}

type RepeatChoice = "no" | Frequency;

const MACHINE_CATS = new Set<ExpenseCat>(["PARQUEADERO", "CUOTA_CREDITO", "SEGURO_SOAT"]);

/** Algo por pagar (D-008, D-022): una vez o "se repite cada quincena / mes / año". */
export function PorPagarForm({ onDone, prefill }: { onDone: () => void; prefill?: PorPagarPrefill }) {
  const uid = useId();
  const actions = useExcavalActions();
  const me = useExcavalData((d) => d.me);
  const suppliers = useExcavalData((d) => d.suppliers);
  const [party, setParty] = useState<PartyOption | null>(
    prefill?.partyId ? { id: prefill.partyId, name: prefill.partyName } : null
  );
  const [amount, setAmount] = useState(prefill?.amount ?? 0);
  const [dueOn, setDueOn] = useState(prefill?.dueOn ?? addDays(today(), 7));
  const [cat, setCat] = useState<ExpenseCat | null>(prefill?.cat ?? null);
  const [machine, setMachine] = useState(prefill?.machine ?? "—");
  const [concept, setConcept] = useState(prefill?.concept ?? "");
  const [repeat, setRepeat] = useState<RepeatChoice>(prefill?.frequency ?? "no");
  const [support, setSupport] = useState<SupportState>({ file: null, uploading: false });
  const isClosed = useMonthClosed();
  const { saving, tried, submit: send } = useSubmit();

  const errors = {
    party: party ? null : "Elige a quién le debes pagar.",
    amount: amount > 0 ? null : "Escribe el valor a pagar.",
    dueOn: !dueOn ? "Elige la fecha de vencimiento." : repeat === "no" && isClosed(dueOn) ? MES_CERRADO : null,
    cat: cat ? null : "Elige una categoría.",
  };
  const valid = Object.values(errors).every((e) => e === null) && !support.uploading;
  const day = Number(dueOn.slice(8, 10));

  function submit() {
    void send(!(!valid || !cat), () =>
      actions.createPayable(
      {
        cat: cat!,
        concept,
        amount,
        dueOn,
        partyId: party?.id ?? null,
        machine,
        reference: "",
        frequency: repeat === "no" ? null : repeat,
        support: support.file,
      },
      onDone
    )
    );
  }

  const repeatNote =
    repeat === "no"
      ? null
      : `Se crearán las cuotas con 45 días de anticipación${repeat === "monthly" ? `, el día ${day} de cada mes` : ""}. Aunque una no se pague, la siguiente aparece igual.`;

  return (
    <>
      <FormHeader
        title="Anotar algo por pagar"
        subtitle={me.role === "secretary" ? "Un socio lo aprueba antes de pagarlo." : "Cuotas, SOAT, proveedores, arriendo…"}
      />
      <FormBody>
        <Field label="¿A quién le debes pagar?" error={tried ? errors.party : null}>
          <PartyPicker
            kind="supplier"
            options={suppliers.map((s) => ({ id: s.id, name: s.name, detail: s.phone || undefined }))}
            value={party}
            onChange={setParty}
            placeholder="Buscar proveedor o tercero"
          />
        </Field>

        <Field label="¿Cuánto hay que pagar?" htmlFor={`${uid}-monto`} error={tried ? errors.amount : null}>
          <MoneyInput id={`${uid}-monto`} value={amount} onChange={setAmount} />
        </Field>

        <Field
          label="¿Cuándo vence?"
          htmlFor={`${uid}-vence`}
          error={tried ? errors.dueOn : null}
          hint={
            dueOn && dueOn < today()
              ? repeat === "no"
                ? "Esa fecha ya pasó: quedará como vencido."
                : "Esa fecha ya pasó: también se anotarán las cuotas atrasadas desde ese día."
              : undefined
          }
        >
          <DateShortcuts
            id={`${uid}-vence`}
            value={dueOn}
            onChange={setDueOn}
            shortcuts={[
              { label: "Hoy", days: 0 },
              { label: "En 7 días", days: 7 },
              { label: "En 15 días", days: 15 },
              { label: "En 30 días", days: 30 },
            ]}
          />
        </Field>

        <Field label="Categoría" error={tried ? errors.cat : null}>
          <CategoryGrid main={PAYABLE_CATS} value={cat} onChange={setCat} />
        </Field>

        <Field
          label="Máquina"
          optional
          hint={cat && MACHINE_CATS.has(cat) ? "Elige la máquina para llevar su rentabilidad." : undefined}
        >
          <MachinePicker value={machine} onChange={setMachine} />
        </Field>

        <Field label="Concepto" optional htmlFor={`${uid}-concepto`} hint="Si lo dejas vacío, se usa la categoría.">
          <Input
            id={`${uid}-concepto`}
            value={concept}
            onChange={(e) => setConcept(e.target.value)}
            placeholder="Ej: cuota mensual leasing o parqueadero enero"
          />
        </Field>

        <Field label="¿Se repite?" hint={repeatNote ?? undefined}>
          <ChoiceGrid<RepeatChoice>
            label="¿Se repite?"
            value={repeat}
            onChange={setRepeat}
            options={[
              { value: "no", label: "No, solo esta vez" },
              { value: "biweekly", label: "Cada quincena" },
              { value: "monthly", label: "Cada mes" },
              { value: "yearly", label: "Cada año" },
            ]}
          />
        </Field>

        <Field label="Foto de la factura o cuenta" optional hint="Puedes subirla después.">
          <SupportPicker label="Tomar foto de la cuenta" value={support} onChange={setSupport} />
        </Field>
      </FormBody>
      <SubmitBar saving={saving}
        label={
          me.role === "secretary"
            ? amount > 0
              ? `Enviar pago de ${formatMoney(amount)} para aprobación`
              : "Enviar para aprobación"
            : amount > 0
              ? `Guardar pago por ${formatMoney(amount)}`
              : "Guardar pago"
        }
        disabled={support.uploading}
        onClick={submit}
      />
    </>
  );
}
