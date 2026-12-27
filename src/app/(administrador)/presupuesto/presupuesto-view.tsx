"use client";

import { useId, useState } from "react";
import Link from "@/components/shared/enlace";
import { AlertTriangle, ChevronRight, Loader2, MessageCircle } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { Hero } from "@/components/layout/hero";
import { Field, MoneyInput, useSubmit } from "@/components/features/forms/form-kit";
import { EmptyState } from "@/components/shared/empty-state";
import { FactList } from "@/components/shared/detail";
import { CollapsibleGroup, GroupHeader, ListRow } from "@/components/shared/list";
import { Plate } from "@/components/shared/plate";
import { StatusBadge, machineStatusIcon, machineStatusLabel, machineStatusTone } from "@/components/shared/status-badge";
import { MachinePhoto } from "@/components/features/machines/machine-photo";
import { cn, plural } from "@/lib/utils";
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

  // Primero las que se pueden ofrecer ya; al final, las que están en taller.
  const orden = { AVAILABLE: 0, WORKING: 1, MAINTENANCE: 2 };
  const porDisponible = [...machines].sort((a, b) => orden[a.status] - orden[b.status]);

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
      <div className={cn("flex flex-col gap-6", quotes.length > 0 && "lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start")}>
        {machines.length === 0 ? (
          <EmptyState title="No hay máquinas para cotizar" text="Pídele a quien administra el sistema que agregue la flota." />
        ) : (
          <section>
            <GroupHeader title="¿Qué máquina vas a cotizar?" meta={plural(machines.length, "equipo", "equipos")} />
            <ul className="cards [--card:290px]">
              {porDisponible.map((m) => (
                <li key={m.code}>
                  <Link
                    href={href({ maquina: m.code })}
                    className="flex h-full flex-col gap-3 overflow-hidden rounded-lg bg-paper p-4 shadow-card transition-shadow duration-150 hover:ring-1 hover:ring-ink active:bg-surface"
                  >
                    <span className="flex flex-col gap-3">
                      <MachinePhoto machine={m} alt="" className="-mx-4 -mt-4 h-40 rounded-none" />
                      <span className="min-w-0">
                        <span className="block font-heading text-section leading-tight font-bold text-ink">{m.name}</span>
                        <span className="block text-meta text-text-3">{m.type}</span>
                        <span className="mt-2 flex flex-wrap items-center gap-1.5">
                          <Plate>{m.code}</Plate>
                          <StatusBadge tone={machineStatusTone(m.status)} icon={machineStatusIcon(m.status)}>
                            {machineStatusLabel(m.status)}
                          </StatusBadge>
                        </span>
                      </span>
                    </span>
                    {m.publicDescription ? <span className="text-meta text-text-2">{m.publicDescription}</span> : null}
                    <span className="mt-auto flex items-end justify-between gap-3 border-t border-divider pt-3">
                      <span>
                        <span className="block text-label text-text-3">Precio sugerido</span>
                        <span className="tabular block font-heading text-section leading-tight font-bold text-ink">
                          {m.suggestedRate > 0 ? `${formatMoney(m.suggestedRate)} la hora` : "Sin tarifa"}
                        </span>
                      </span>
                      <span className="inline-flex min-h-8 items-center gap-0.5 text-meta font-semibold text-ink">
                        Cotizar <ChevronRight aria-hidden className="h-5 w-5" />
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        {historial}
      </div>
    </PageShell>
  );
}

/** Las duraciones que más se cotizan, a 8 horas por día. */
const HORAS = [
  { value: 8, label: "1 día" },
  { value: 40, label: "5 días" },
  { value: 80, label: "10 días" },
  { value: 200, label: "25 días" },
];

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
      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-2 lg:items-start 3xl:grid-cols-3">
        <section className="flex flex-col gap-5 rounded-lg bg-paper p-4 shadow-card lg:p-5">
          <div className="flex items-center gap-3 3xl:hidden">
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
            <div role="group" aria-label="Horas de siempre" className="mt-2 grid grid-cols-4 gap-2">
              {HORAS.map((h) => (
                <button
                  key={h.value}
                  type="button"
                  aria-pressed={hours === h.value}
                  onClick={() => setHoursText(String(h.value))}
                  className={cn(
                    "min-h-14 rounded-md border px-1 text-center text-label leading-tight transition-colors duration-150",
                    hours === h.value ? "border-ink bg-accent-100 text-ink ring-1 ring-ink ring-inset" : "border-border-control bg-paper text-text-2 hover:bg-surface active:bg-surface-strong"
                  )}
                >
                  <span className="tabular block text-body font-semibold text-ink">{h.value} h</span>
                  {h.label}
                </button>
              ))}
            </div>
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
        <div className="flex flex-col gap-6 3xl:contents">
          <section className="flex flex-col gap-4 rounded-lg bg-paper p-4 shadow-card lg:p-5 3xl:order-first">
            <MachinePhoto machine={machine} alt={machine.name} className="h-44 w-full 3xl:h-72" />
            <div className="hidden items-center gap-3 3xl:flex">
              <Plate size="lg">{machine.code}</Plate>
              <h2 className="min-w-0 flex-1 text-section leading-snug font-bold text-ink">{machine.name}</h2>
              <Button type="button" variant="outline" onClick={onChange}>
                Cambiar
              </Button>
            </div>
            {machine.status === "AVAILABLE" ? null : (
              <p className={cn("flex items-center gap-2 rounded-md px-3 py-2.5 text-meta font-semibold", machine.status === "MAINTENANCE" ? "bg-status-maintenance-bg text-status-maintenance-text" : "bg-status-available-bg text-status-available-text")}>
                <AlertTriangle aria-hidden className="h-5 w-5 shrink-0" />
                {machine.status === "MAINTENANCE" ? "Está en taller: confirma cuándo sale antes de prometerla." : `Está trabajando en ${machine.location}: confirma cuándo queda libre.`}
              </p>
            )}
            {machine.publicDescription ? <p className="text-body text-text-2">{machine.publicDescription}</p> : null}
            <FactList items={[{ label: "Tipo", value: machine.type }, ...machine.specs]} />
          </section>
          {historial}
        </div>
      </div>
    </PageShell>
  );
}
