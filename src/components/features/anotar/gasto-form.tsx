"use client";

import { useId, useState } from "react";
import { DetailColumn, DetailColumns } from "@/components/shared/detail";
import { Input } from "@/components/ui/input";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { useMonthClosed } from "@/lib/excaval/use-views";
import { useIsDesktop } from "@/lib/use-is-desktop";
import { formatMoney } from "@/lib/excaval/money";
import { today } from "@/lib/excaval/dates";
import { EXPENSE_CATS_MAIN, EXPENSE_CATS_MORE, type ExpenseCat, type PaymentMethod } from "@/lib/excaval/types";
import {
  CategoryGrid,
  Field,
  FormBody,
  FormHeader,
  MachinePicker,
  MoneyInput,
  PaymentDetailsField,
  SubmitBar,
  SupportPicker,
  type SupportState,
  useSubmit,
} from "@/components/features/forms/form-kit";

/** Anotar gasto (D-010, D-053): primero cuánto y enseguida la foto. Meta: ≤ 4 toques + el monto. */
export function GastoForm({ onDone }: { onDone: () => void }) {
  const uid = useId();
  const actions = useExcavalActions();
  const isClosed = useMonthClosed();
  const isDesktop = useIsDesktop();
  const [support, setSupport] = useState<SupportState>({ file: null, uploading: false });
  const [amount, setAmount] = useState(0);
  const [cat, setCat] = useState<ExpenseCat | null>(null);
  const [machine, setMachine] = useState("—");
  const [note, setNote] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("efectivo");
  const [date, setDate] = useState(today());
  const { saving, tried, submit: send } = useSubmit();

  const hasPhoto = support.file !== null;
  const errors = {
    amount: amount > 0 ? null : "Escribe cuánto pagaste.",
    cat: cat ? null : "Elige en qué se gastó.",
    note: hasPhoto || note.trim().length >= 3 ? null : "Sube la foto del recibo o escribe qué se compró.",
  };
  const valid = !errors.amount && !errors.cat && !errors.note && !support.uploading && !isClosed(date);

  function submit() {
    void send(!(!valid || !cat), () =>
      actions.addExpense(
      { cat: cat!, desc: note.trim(), amount, machine, photo: hasPhoto, method, date, support: support.file },
      onDone
    )
    );
  }

  return (
    <>
      <FormHeader title="Anotar gasto" subtitle="Algo que ya se pagó." />
      <FormBody>
        <DetailColumns>
          <DetailColumn>
            <Field label="¿Cuánto pagaste?" htmlFor={`${uid}-monto`} error={tried ? errors.amount : null}>
              <MoneyInput id={`${uid}-monto`} value={amount} onChange={setAmount} autoFocus={isDesktop === true} />
            </Field>

            <Field label="Foto del recibo" hint={hasPhoto ? undefined : "Si no la tienes, puedes subirla después."}>
              <SupportPicker label="Tomar foto" value={support} onChange={setSupport} />
            </Field>

            <Field label="¿En qué se gastó?" error={tried ? errors.cat : null}>
              <CategoryGrid main={EXPENSE_CATS_MAIN} more={EXPENSE_CATS_MORE} value={cat} onChange={setCat} />
            </Field>
          </DetailColumn>
          <DetailColumn>
            <Field label="¿Para qué máquina?" optional>
              <MachinePicker value={machine} onChange={setMachine} noneLabel="Ninguna, es de la oficina" />
            </Field>

            <Field
              label="¿Qué compraste o pagaste?"
              optional={hasPhoto}
              htmlFor={`${uid}-nota`}
              hint={hasPhoto ? "Opcional porque ya subiste el recibo." : undefined}
              error={tried ? errors.note : null}
            >
              <Input
                id={`${uid}-nota`}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ej: filtros hidráulicos o 40 galones de ACPM"
              />
            </Field>

            <Field label="Fecha y medio de pago">
              <PaymentDetailsField date={date} method={method} onDate={setDate} onMethod={setMethod} />
            </Field>
          </DetailColumn>
        </DetailColumns>
      </FormBody>
      <SubmitBar saving={saving}
        label={`Guardar gasto${amount > 0 ? ` de ${formatMoney(amount)}` : ""}${hasPhoto || amount === 0 ? "" : " sin foto"}`}
        disabled={support.uploading}
        onClick={submit}
      />
    </>
  );
}
