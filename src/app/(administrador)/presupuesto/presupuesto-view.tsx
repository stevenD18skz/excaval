"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Check } from "lucide-react";
import { MobileHeader } from "@/components/layout/mobile-header";
import { DesktopTopbar } from "@/components/layout/desktop-topbar";
import { Plate } from "@/components/shared/plate";
import { Money } from "@/components/shared/money";
import { SectionLabel } from "@/components/shared/section-label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MachinePhoto } from "@/components/features/machines/machine-photo";
import { showActionToast } from "@/components/layout/action-toast";
import { useExcavalStore } from "@/lib/excaval/store";
import { formatMoney } from "@/lib/excaval/money";
import { formatShortDate } from "@/lib/excaval/dates";
import type { Machine, Quote } from "@/lib/excaval/types";

function buildHref(base: string, params: URLSearchParams) {
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}

function digitsToAmount(digits: string): number {
  return digits ? parseInt(digits, 10) : 0;
}

function formatDigits(digits: string): string {
  return digits ? digitsToAmount(digits).toLocaleString("es-CO") : "";
}

interface CalculatorBodyProps {
  machines: Machine[];
  machine: Machine | null;
  clientName: string;
  hoursDigits: string;
  rateDigits: string;
  hours: number;
  rate: number;
  total: number;
  valid: boolean;
  onSelectMachine: (code: string) => void;
  onChangeMachine: () => void;
  onClientNameChange: (v: string) => void;
  onHoursChange: (v: string) => void;
  onRateChange: (v: string) => void;
  onSave: () => void;
}

function CalculatorBody({
  machines,
  machine,
  clientName,
  hoursDigits,
  rateDigits,
  hours,
  rate,
  total,
  valid,
  onSelectMachine,
  onChangeMachine,
  onClientNameChange,
  onHoursChange,
  onRateChange,
  onSave,
}: CalculatorBodyProps) {
  if (!machine) {
    return (
      <div>
        <SectionLabel>1. Elige la máquina</SectionLabel>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {machines.map((m) => (
            <button
              key={m.code}
              type="button"
              onClick={() => onSelectMachine(m.code)}
              className="flex min-h-16 flex-col items-start gap-1.5 border border-border-control p-3 text-left hover:bg-surface"
            >
              <span className="text-body font-semibold text-ink">{m.name}</span>
              <span className="flex items-center gap-2">
                <Plate variant="dark">{m.code}</Plate>
                <span className="text-meta text-text-3">{m.type}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <SectionLabel>2. Datos del servicio</SectionLabel>
        <button
          type="button"
          onClick={onChangeMachine}
          className="inline-flex min-h-12 shrink-0 items-center text-meta font-semibold text-ink underline underline-offset-4"
        >
          Cambiar máquina
        </button>
      </div>

      <div className="flex gap-3 border border-ink p-3">
        <MachinePhoto src={machine.photo} alt={machine.name} priority className="h-20 w-20" />
        <div className="min-w-0 flex-1">
          <div className="text-section font-semibold text-ink">{machine.name}</div>
          <div className="mt-0.5 flex items-center gap-2">
            <Plate variant="dark">{machine.code}</Plate>
            <span className="text-meta text-text-3">{machine.type}</span>
          </div>
          <p className="mt-1 line-clamp-2 text-meta text-text-2">{machine.publicDescription}</p>
        </div>
      </div>

      <div>
        <label htmlFor="cot-cliente" className="text-meta font-semibold text-ink">
          Cliente <span className="font-normal text-text-3">(opcional)</span>
        </label>
        <Input
          id="cot-cliente"
          value={clientName}
          onChange={(e) => onClientNameChange(e.target.value)}
          placeholder="Ej: Constructora Andina S.A.S."
          className="mt-1.5"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="cot-horas" className="text-meta font-semibold text-ink">
            Horas de trabajo
          </label>
          <input
            id="cot-horas"
            inputMode="numeric"
            value={hoursDigits}
            onChange={(e) => onHoursChange(e.target.value.replace(/\D/g, ""))}
            placeholder="0"
            className="tabular mt-1.5 flex min-h-14 w-full items-center border border-border-control bg-paper px-3.5 text-right font-heading text-figure font-bold text-ink outline-none focus:border-2 focus:border-ink"
          />
        </div>
        <div>
          <label htmlFor="cot-precio" className="text-meta font-semibold text-ink">
            Precio por hora
          </label>
          <div className="mt-1.5 flex min-h-14 items-center gap-1 border border-border-control bg-paper px-3 focus-within:border-2 focus-within:border-ink">
            <span aria-hidden className="text-body font-semibold text-ink">$</span>
            <input
              id="cot-precio"
              inputMode="numeric"
              value={formatDigits(rateDigits)}
              onChange={(e) => onRateChange(e.target.value.replace(/\D/g, ""))}
              placeholder="0"
              className="tabular w-full bg-transparent text-right text-section font-semibold text-ink outline-none"
            />
          </div>
        </div>
      </div>

      <div aria-live="polite" className="bg-ink p-4 text-paper">
        <span className="text-label font-semibold text-accent-500">Valor de la cotización</span>
        <div className="tabular mt-1 font-heading text-hero font-bold">
          <Money value={total} className="text-paper" />
        </div>
        <div className="mt-1 text-meta text-text-on-dark">
          {hours || 0} horas × {formatMoney(rate)} la hora
        </div>
      </div>

      <Button type="button" size="lg" disabled={!valid} onClick={onSave}>
        <Check aria-hidden strokeWidth={2.2} />
        Guardar cotización
      </Button>
    </div>
  );
}

function QuoteHistory({ quotes, machines }: { quotes: Quote[]; machines: Machine[] }) {
  function machineName(code: string): string {
    return machines.find((m) => m.code === code)?.name ?? code;
  }

  return (
    <div>
      <SectionLabel>Últimas cotizaciones</SectionLabel>
      <div className="mt-3 flex flex-col gap-2">
        {quotes.map((q) => (
          <div key={q.id} className="flex items-center gap-3 border border-divider p-3">
            <span className="min-w-0 flex-1">
              <span className="block text-body font-semibold text-ink">{q.clientName}</span>
              <span className="block text-meta text-text-3">
                {machineName(q.machineCode)} · {q.hours} h × {formatMoney(q.ratePerHour)} · {formatShortDate(q.date)}
              </span>
            </span>
            <span className="tabular shrink-0 text-body font-semibold text-ink">
              {formatMoney(q.total)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PresupuestoView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedCode = searchParams.get("maquina");

  const machines = useExcavalStore((s) => s.machines);
  const quotes = useExcavalStore((s) => s.quotes);
  const addQuote = useExcavalStore((s) => s.addQuote);

  const machine = selectedCode ? machines.find((m) => m.code === selectedCode) ?? null : null;

  const [clientName, setClientName] = useState("");
  const [hoursDigits, setHoursDigits] = useState("");
  const [rateDigits, setRateDigits] = useState("");

  function selectMachine(code: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("maquina", code);
    router.push(buildHref("/presupuesto", params));
    const next = machines.find((m) => m.code === code);
    setRateDigits(next ? String(next.suggestedRate) : "");
    setHoursDigits("");
    setClientName("");
  }

  function changeMachine() {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("maquina");
    router.push(buildHref("/presupuesto", params));
  }

  const hours = digitsToAmount(hoursDigits);
  const rate = digitsToAmount(rateDigits);
  const total = hours * rate;
  const valid = !!machine && hours > 0 && rate > 0;

  function handleSave() {
    if (!machine || !valid) return;
    addQuote({
      machineCode: machine.code,
      clientName: clientName.trim() || "Cliente por definir",
      hours,
      ratePerHour: rate,
    });
    showActionToast(`Cotización guardada: ${machine.name}, ${formatMoney(total)}.`);
  }

  const recentQuotes = quotes.slice(0, 5);

  const calculator = (
    <CalculatorBody
      machines={machines}
      machine={machine}
      clientName={clientName}
      hoursDigits={hoursDigits}
      rateDigits={rateDigits}
      hours={hours}
      rate={rate}
      total={total}
      valid={valid}
      onSelectMachine={selectMachine}
      onChangeMachine={changeMachine}
      onClientNameChange={setClientName}
      onHoursChange={setHoursDigits}
      onRateChange={setRateDigits}
      onSave={handleSave}
    />
  );

  return (
    <>
      <div className="lg:hidden">
        <MobileHeader title="Cotizar" meta="Calculadora" />
        <main className="flex flex-col gap-4 px-4 pt-4 pb-[110px]">
          {calculator}
          {recentQuotes.length > 0 ? (
            <QuoteHistory quotes={recentQuotes} machines={machines} />
          ) : null}
        </main>
      </div>

      <div className="hidden lg:flex lg:flex-1 lg:flex-col">
        <DesktopTopbar title="Calcular una cotización" />
        <main className="flex-1 overflow-y-auto px-6 py-5 pb-8">
          <div className="mx-auto flex max-w-3xl flex-col gap-4">
            {calculator}
            {recentQuotes.length > 0 ? (
              <QuoteHistory quotes={recentQuotes} machines={machines} />
            ) : null}
          </div>
        </main>
      </div>
    </>
  );
}
