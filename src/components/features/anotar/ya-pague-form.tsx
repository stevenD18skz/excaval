"use client";

import { useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { useExcavalData } from "@/lib/excaval/data-context";
import { formatMoney } from "@/lib/excaval/money";
import { MES_CERRADO, useMonthClosed } from "@/lib/excaval/use-views";
import { today } from "@/lib/excaval/dates";
import { EXPENSE_CAT_META, type Payable, type PaymentMethod } from "@/lib/excaval/types";
import {
  AmountShortcuts,
  Field,
  FormBody,
  FormHeader,
  MoneyInput,
  PaymentDetailsField,
  SubmitBar,
  SupportPicker,
  type SupportState,
  useSubmit,
} from "@/components/features/forms/form-kit";

/** "Ya pagué" sobre algo por pagar: total o parcial, foto del comprobante primero. */
export function YaPagueForm({ payableId, onDone }: { payableId: string; onDone: () => void }) {
  const payable = useExcavalData((d) => d.payables.find((p) => p.id === payableId));
  if (!payable) {
    return (
      <>
        <FormHeader title="Anotar pago hecho" />
        <FormBody>
          <p className="text-body text-ink">Esa cuenta ya no tiene saldo pendiente.</p>
        </FormBody>
      </>
    );
  }
  return <Body payable={payable} onDone={onDone} />;
}

function Body({ payable, onDone }: { payable: Payable; onDone: () => void }) {
  const uid = useId();
  const actions = useExcavalActions();
  const me = useExcavalData((d) => d.me);
  const [amount, setAmount] = useState(payable.remaining);
  const [date, setDate] = useState(today());
  const [method, setMethod] = useState<PaymentMethod>("transferencia");
  const [note, setNote] = useState("");
  const [support, setSupport] = useState<SupportState>({ file: null, uploading: false });
  const { saving, tried, submit: send } = useSubmit();
  const saldo = payable.remaining;
  const blocked = payable.awaitingApproval && me.role !== "owner";

  const isClosed = useMonthClosed();
  const error = isClosed(date)
    ? MES_CERRADO
    : amount <= 0
      ? "Escribe cuánto pagaste."
      : amount > saldo
        ? `Solo faltan ${formatMoney(saldo)}. El valor no puede ser mayor.`
        : null;

  function submit() {
    void send(!(error || support.uploading || blocked), () =>
      actions.payPayable(payable, amount, { date, method, note, support: support.file }, onDone)
    );
  }

  return (
    <>
      <FormHeader title="Anotar pago hecho" />
      <FormBody>
        <div className="border border-ink bg-surface p-3">
          <p className="text-body font-semibold text-ink">{payable.partyName || payable.concept}</p>
          <p className="text-meta text-text-2">
            {payable.concept} · {EXPENSE_CAT_META[payable.cat].label}
          </p>
          <p className="mt-2 text-meta font-semibold text-text-2">Falta por pagar</p>
          <p className="tabular font-heading text-figure font-bold text-ink">{formatMoney(saldo)}</p>
          {payable.paid > 0 ? (
            <p className="text-meta text-text-2">
              Pagado {formatMoney(payable.paid)} de {formatMoney(payable.amount)}
            </p>
          ) : null}
        </div>

        {blocked ? (
          <p role="alert" className="border-2 border-status-available-border bg-status-available-bg p-3 text-body font-semibold text-ink">
            Esperando aprobación de un socio. Se habilita cuando un socio lo apruebe.
          </p>
        ) : null}

        <Field label="Foto del comprobante" hint={support.file ? undefined : "Sin foto quedará marcado Sin soporte."}>
          <SupportPicker label="Tomar foto del comprobante" value={support} onChange={setSupport} big />
        </Field>

        <Field
          label="¿Cuánto pagaste?"
          htmlFor={`${uid}-monto`}
          error={tried ? error : null}
          hint={amount > 0 && amount < saldo ? `Quedarán faltando ${formatMoney(saldo - amount)} por pagar.` : undefined}
        >
          <div className="flex flex-col gap-2">
            <AmountShortcuts remaining={saldo} onPick={setAmount} order="all-first" />
            <MoneyInput id={`${uid}-monto`} value={amount} onChange={setAmount} />
          </div>
        </Field>

        <Field label="Fecha y medio de pago">
          <PaymentDetailsField date={date} method={method} onDate={setDate} onMethod={setMethod} />
        </Field>

        <Field label="Nota" optional htmlFor={`${uid}-nota`}>
          <Input
            id={`${uid}-nota`}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ej: transferencia Bancolombia #4421"
          />
        </Field>
      </FormBody>
      <SubmitBar saving={saving}
        label={amount > 0 ? `Registrar pago de ${formatMoney(amount)}` : "Registrar pago"}
        disabled={support.uploading || blocked}
        onClick={submit}
      />
    </>
  );
}
