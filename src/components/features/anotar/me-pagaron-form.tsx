"use client";

import { useId, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { useExcavalData } from "@/lib/excaval/data-context";
import { MES_CERRADO, useInvoiceViews, useMonthClosed } from "@/lib/excaval/use-views";
import { formatMoney } from "@/lib/excaval/money";
import { today } from "@/lib/excaval/dates";
import type { InvoiceView, PaymentMethod } from "@/lib/excaval/types";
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

/** Me pagaron: elegir la factura (si no viene elegida) y anotar abono o pago completo. */
export function MePagaronForm({
  onDone,
  invoiceId,
  onNewInvoice,
}: {
  onDone: () => void;
  invoiceId?: string;
  onNewInvoice: () => void;
}) {
  const invoices = useInvoiceViews();
  const clients = useExcavalData((d) => d.clients);
  const clientName = useMemo(() => new Map(clients.map((c) => [c.id, c.name])), [clients]);
  const [selected, setSelected] = useState<string | null>(invoiceId ?? null);
  const invoice = selected ? invoices.find((i) => i.id === selected) : undefined;

  if (!invoice || invoice.remaining <= 0) {
    return (
      <InvoiceChooser
        invoices={invoices}
        clientName={clientName}
        onPick={setSelected}
        onNewInvoice={onNewInvoice}
      />
    );
  }
  return (
    <PaymentForm
      key={invoice.id}
      invoice={invoice}
      client={clientName.get(invoice.clientId) ?? "Cliente"}
      onChange={invoiceId ? undefined : () => setSelected(null)}
      onDone={onDone}
    />
  );
}

function InvoiceChooser({
  invoices,
  clientName,
  onPick,
  onNewInvoice,
}: {
  invoices: InvoiceView[];
  clientName: Map<string, string>;
  onPick: (id: string) => void;
  onNewInvoice: () => void;
}) {
  const [query, setQuery] = useState("");
  const pending = invoices
    .filter((i) => i.remaining > 0)
    .sort((a, b) => Number(b.overdue) - Number(a.overdue) || a.dueOn.localeCompare(b.dueOn));
  const q = query.trim().toLowerCase();
  const shown = q
    ? pending.filter(
        (i) =>
          (clientName.get(i.clientId) ?? "").toLowerCase().includes(q) ||
          i.reference.toLowerCase().includes(q) ||
          i.concept.toLowerCase().includes(q)
      )
    : pending;

  return (
    <>
      <FormHeader title="Anotar que me pagaron" subtitle="¿Qué factura te pagaron?" />
      <FormBody>
        {pending.length === 0 ? (
          <div className="flex flex-col gap-3 border border-divider p-4">
            <p className="text-body font-semibold text-ink">Ningún cliente tiene saldo pendiente.</p>
            <Button type="button" variant="outline" onClick={onNewInvoice}>
              Anotar nueva factura
            </Button>
          </div>
        ) : (
          <>
            <div className="flex min-h-14 items-center gap-2 border border-border-control px-3.5 focus-ring-within">
              <Search aria-hidden className="h-5 w-5 text-text-2" />
              <input
                aria-label="Buscar cliente o factura"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar cliente o factura"
                className="w-full bg-transparent text-field text-ink outline-none"
              />
            </div>
            <ul className="flex flex-col gap-2">
              {shown.map((i) => (
                <li key={i.id}>
                  <button
                    type="button"
                    onClick={() => onPick(i.id)}
                    className="flex w-full flex-col gap-1 border border-border-control p-3 text-left hover:bg-surface"
                  >
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="text-body font-semibold text-ink">{clientName.get(i.clientId)}</span>
                      <span className="tabular text-body font-bold text-ink">Falta {formatMoney(i.remaining)}</span>
                    </span>
                    <span className="text-meta text-text-2">{i.concept}</span>
                    <span
                      className={
                        i.overdue
                          ? "text-meta font-semibold text-status-maintenance-text"
                          : "text-meta text-text-2"
                      }
                    >
                      {i.dueLabel} · Factura {i.reference}
                    </span>
                  </button>
                </li>
              ))}
              {shown.length === 0 ? (
                <li className="text-meta text-text-2">No encontramos facturas con esa búsqueda.</li>
              ) : null}
            </ul>
          </>
        )}
      </FormBody>
    </>
  );
}

function PaymentForm({
  invoice,
  client,
  onChange,
  onDone,
}: {
  invoice: InvoiceView;
  client: string;
  onChange?: () => void;
  onDone: () => void;
}) {
  const uid = useId();
  const actions = useExcavalActions();
  const [amount, setAmount] = useState(0);
  const [date, setDate] = useState(today());
  const [method, setMethod] = useState<PaymentMethod>("transferencia");
  const [note, setNote] = useState("");
  const [support, setSupport] = useState<SupportState>({ file: null, uploading: false });
  const { saving, tried, submit: send } = useSubmit();
  const saldo = invoice.remaining;

  const isClosed = useMonthClosed();
  const error = isClosed(date)
    ? MES_CERRADO
    : amount <= 0
      ? "Escribe cuánto te pagaron."
      : amount > saldo
        ? `Solo faltan ${formatMoney(saldo)}. El valor no puede ser mayor.`
        : null;
  const hint =
    amount === saldo
      ? "Con esto la factura queda pagada completa."
      : amount > 0 && amount < saldo
        ? `Quedarán faltando ${formatMoney(saldo - amount)}.`
        : undefined;

  function submit() {
    void send(!(error || support.uploading), () =>
      actions.recordInvoicePayment(invoice.id, client, saldo, amount, { date, method, note, support: support.file }, onDone)
    );
  }

  return (
    <>
      <FormHeader title="Anotar que me pagaron" />
      <FormBody>
        <div className="border border-ink bg-accent-100 p-3">
          <p className="text-body font-semibold text-ink">{client}</p>
          <p className="text-meta text-text-2">
            {invoice.concept} · Factura {invoice.reference}
          </p>
          <p className="mt-2 text-meta font-semibold text-text-2">Falta por cobrar</p>
          <p className="tabular font-heading text-figure font-bold text-ink">{formatMoney(saldo)}</p>
          <p className="text-meta text-text-2">Total de la factura: {formatMoney(invoice.amount)}</p>
          {onChange ? (
            <Button type="button" variant="outline" className="mt-2" onClick={onChange}>
              Cambiar factura
            </Button>
          ) : null}
        </div>

        <Field label="¿Cuánto te pagaron?" htmlFor={`${uid}-monto`} error={tried ? error : null} hint={hint}>
          <div className="flex flex-col gap-2">
            <AmountShortcuts remaining={saldo} onPick={setAmount} />
            <MoneyInput id={`${uid}-monto`} value={amount} onChange={setAmount} />
          </div>
        </Field>

        <Field label="Fecha y medio de pago">
          <PaymentDetailsField date={date} method={method} onDate={setDate} onMethod={setMethod} />
        </Field>

        <Field label="Foto del comprobante" optional>
          <SupportPicker label="Subir foto del comprobante" value={support} onChange={setSupport} />
        </Field>

        <Field label="Nota" optional htmlFor={`${uid}-nota`}>
          <Input
            id={`${uid}-nota`}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ej: transferencia Bancolombia"
          />
        </Field>
      </FormBody>
      <SubmitBar saving={saving}
        label={
          amount > 0 && amount === saldo
            ? `Anotar pago completo de ${formatMoney(amount)}`
            : amount > 0
              ? `Anotar abono de ${formatMoney(amount)}`
              : "Anotar pago"
        }
        disabled={support.uploading}
        onClick={submit}
      />
    </>
  );
}
