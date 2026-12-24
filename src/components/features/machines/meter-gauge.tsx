"use client";

import { ExcavalIcon } from "@/components/icons/excaval-icon";
import { useExcavalData } from "@/lib/excaval/data-context";
import { monthKey, monthName, shiftMonth, today } from "@/lib/excaval/dates";
import { hourStats, periodRange } from "@/lib/excaval/rendimiento";
import type { Machine } from "@/lib/excaval/types";
import { cn } from "@/lib/utils";

const fmt = (n: number) => n.toLocaleString("es-CO", { maximumFractionDigits: 1 });

/**
 * El horómetro (o el kilometraje) y cuánto avanzó este mes, contra el mes
 * pasado de la misma máquina: horas y kilómetros nunca se comparan entre sí (D-053).
 */
export function MeterGauge({ machine: m, className }: { machine: Machine; className?: string }) {
  const readings = useExcavalData((d) => d.readings);
  const mes = monthKey(today());
  const avance = (month: string) => {
    const { start, end } = periodRange(month, "mes");
    return hourStats(m.code, readings, [], [], start, end).worked;
  };
  const este = avance(mes);
  const anterior = avance(shiftMonth(mes, -1));
  const unit = m.meterUnit ?? "h";
  // Con una sola lectura no hay resta posible, pero sí hubo lectura.
  const leida = readings.some((r) => r.machineCode === m.code && monthKey(r.date) === mes);
  const max = Math.max(este ?? 0, anterior ?? 0, 1);

  return (
    <div className={cn("flex items-start gap-2.5", className)}>
      <ExcavalIcon name="horometro" className="mt-0.5 h-7 w-7 text-ink" />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="tabular font-heading text-section leading-tight font-bold whitespace-nowrap text-ink">
            <span className="sr-only">{unit === "km" ? "Kilometraje" : "Horómetro"} </span>
            {m.hours}
          </span>
          <span className="tabular text-label text-text-2">{este === null ? (leida ? "Falta otra lectura" : "Sin lecturas este mes") : `${fmt(este)} ${unit} este mes`}</span>
        </p>
        {/* Sin el mes pasado no hay contra qué medir: una barra llena no diría nada. */}
        {este !== null && anterior !== null ? (
          <>
            <span aria-hidden className="relative mt-1 block h-2 bg-surface-strong">
              <span className="block h-full bg-chart-in ring-[1.5px] ring-ink ring-inset" style={{ width: `${(este / max) * 100}%` }} />
              <span className="absolute -inset-y-1 w-[3px] -translate-x-full bg-ink" style={{ left: `${(anterior / max) * 100}%` }} />
            </span>
            <span className="tabular mt-1 block text-label text-text-3">
              En {monthName(shiftMonth(mes, -1))} fueron {fmt(anterior)} {unit}
            </span>
          </>
        ) : null}
      </div>
    </div>
  );
}
