"use client";

import { useId, useState } from "react";
import { Loader2, MessageCircle } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { Hero } from "@/components/layout/hero";
import { Field, MoneyInput, useSubmit } from "@/components/features/forms/form-kit";
import { EmptyState } from "@/components/shared/empty-state";
import { CollapsibleGroup, ListGroup, ListRow } from "@/components/shared/list";
import { Plate } from "@/components/shared/plate";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useExcavalData } from "@/lib/excaval/data-context";
import { formatShortDate } from "@/lib/excaval/dates";
import { cotizacionHref } from "@/lib/excaval/whatsapp";
import { formatMoney } from "@/lib/excaval/money";
import type { Machine } from "@/lib/excaval/types";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { useUrlParams } from "@/lib/excaval/use-url-params";

/** Cotizar: elige la máquina, escribe las horas y el panel muestra el valor. No crea ningún cobro. */
export function PresupuestoView() {
  const { params, href, set } = useUrlParams("/presupuesto");
  const machines = useExcavalData((d) => d.machines);
  const quotes = useExcavalData((d) => d.quotes);
  const machine = machines.find((m) => m.code === params.get("maquina")) ?? null;

  const historial = (
    <CollapsibleGroup
      title="Últimas cotizaciones"
      items={quotes.map((q) => (
        <ListRow
          key={q.id}
          title={q.clientName}
          sub={`${machines.find((m) => m.code === q.machineCode)?.name ?? q.machineCode} · ${q.hours} h a ${formatMoney(q.ratePerHour)}`}
          note={formatShortDate(q.date)}
          amount={formatMoney(q.total)}
        />
      ))}
    />
  );

  if (machine) return <Calculadora key={machine.code} machine={machine} historial={historial} onChange={() => set({ maquina: null })} />;

  return (
    <PageShell title="Cotizar" back={VOLVER}>
      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-2 lg:items-start">
        {machines.length === 0 ? (
          <EmptyState title="No hay máquinas para cotizar" text="Pídele a quien administra el sistema que agregue la flota." />
        ) : (
          <ListGroup title="¿Qué máquina vas a cotizar?">
            {machines.map((m) => (
              <ListRow
                key={m.code}
                href={href({ maquina: m.code })}
                leading={<Plate size="lg">{m.code}</Plate>}
                title={m.name}
                sub={m.suggestedRate > 0 ? `${formatMoney(m.suggestedRate)} la hora` : "Sin tarifa sugerida"}
              />
            ))}
          </ListGroup>
        )}
        {historial}
      </div>
    </PageShell>
  );
}

const VOLVER = { href: "/maquinas", label: "Máquinas" };

function Calculadora({ machine, historial, onChange }: { machine: Machine; historial: React.ReactNode; onChange: () => void }) {
  const uid = useId();
  const actions = useExcavalActions();
  const { saving, tried, submit } = useSubmit();
  const [clientName, setClientName] = useState("");
  const [hoursText, setHoursText] = useState("");
  const [rate, setRate] = useState(machine.suggestedRate);
  const hours = Number(hoursText || 0);
  const total = hours * rate;

  return (
    <PageShell title="Cotizar" back={VOLVER}>
      <div aria-live="polite" className="band">
        <Hero
          boxed
          className="p-0"
          label="Valor de la cotización"
          value={formatMoney(total)}
          sub={hours > 0 ? `${hours} horas a ${formatMoney(rate)} la hora` : "Escribe las horas para calcular"}
        />
      </div>
      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-2 lg:items-start">
        <section className="flex flex-col gap-5 rounded-lg bg-paper p-4 shadow-card lg:p-5">
          <div className="flex items-center gap-3">
            <Plate size="lg">{machine.code}</Plate>
            <h2 className="min-w-0 flex-1 text-body leading-snug font-semibold text-ink">{machine.name}</h2>
            <Button type="button" variant="outline" onClick={onChange}>
              Cambiar
            </Button>
          </div>
          <Field label="Horas de trabajo" htmlFor={`${uid}-horas`} error={tried && hours <= 0 ? "Escribe cuántas horas dura el trabajo." : null}>
            <Input
              id={`${uid}-horas`}
              inputMode="numeric"
              value={hoursText}
              onChange={(e) => setHoursText(e.target.value.replace(/\D/g, "").slice(0, 5))}
              className="tabular h-14 text-figure font-semibold"
            />
          </Field>
          <Field label="Precio por hora" htmlFor={`${uid}-precio`} error={tried && rate <= 0 ? "Escribe el precio por hora." : null}>
            <MoneyInput id={`${uid}-precio`} value={rate} onChange={setRate} />
          </Field>
          <Field label="Cliente" htmlFor={`${uid}-cliente`} optional>
            <Input id={`${uid}-cliente`} value={clientName} onChange={(e) => setClientName(e.target.value)} className="h-14" />
          </Field>
          <Button
            type="button"
            size="lg"
            disabled={saving}
            onClick={() =>
              void submit(hours > 0 && rate > 0, () =>
                actions.addQuote(
                  { machineCode: machine.code, clientName: clientName.trim() || "Cliente por definir", hours, ratePerHour: rate },
                  `Cotización guardada: ${machine.name}, ${formatMoney(total)}.`
                )
              )
            }
          >
            {saving ? <Loader2 aria-hidden className="animate-spin" /> : null}
            {saving ? "Guardando…" : total > 0 ? `Guardar cotización de ${formatMoney(total)}` : "Guardar cotización"}
          </Button>
          {total > 0 ? (
            <Button
              render={<a href={cotizacionHref({ machine: machine.name, client: clientName.trim(), hours, rate, total })} target="_blank" rel="noopener noreferrer" />}
              nativeButton={false}
              variant="outline"
            >
              <MessageCircle aria-hidden /> Enviar por WhatsApp
            </Button>
          ) : null}
          <p className="text-meta text-text-2">Guardar la cotización no crea ningún cobro.</p>
        </section>
        {historial}
      </div>
    </PageShell>
  );
}
