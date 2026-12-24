"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import type { MonthSummary } from "@/lib/excaval/aggregates";
import { capitalize, monthYearLabel } from "@/lib/excaval/dates";
import { formatMoney } from "@/lib/excaval/money";
import { niceScale } from "@/lib/excaval/resultados";
import { AXIS_NOTE, Readout, YAxis } from "./chart-card";

/** Dos columnas por mes, a la misma escala. Tocar un mes muestra sus cifras completas arriba. */
export function MonthColumns({ months, labels = ["Entró", "Salió"] }: { months: MonthSummary[]; labels?: [string, string] }) {
  const [picked, setPicked] = useState<string | null>(null);
  const at = months.find((m) => m.key === picked) ?? months[months.length - 1];
  const { top, ticks } = niceScale(Math.max(...months.flatMap((m) => [m.entro, m.salio])));

  return (
    <div>
      <Readout
        when={capitalize(monthYearLabel(at.key))}
        items={[
          { label: labels[0], value: formatMoney(at.entro), tone: "in" },
          { label: labels[1], value: formatMoney(at.salio), tone: "out" },
        ]}
      />
      <div className="mt-5 pl-9">
        <div className="relative h-40 lg:h-48">
          <YAxis ticks={ticks} top={top} />
          <div className="absolute inset-0 flex justify-around">
            {months.map((m) => (
              <div key={m.key} aria-hidden className={cn("flex h-full max-w-24 flex-1 items-end justify-center gap-0.5 ", m.key === at.key && months.length > 1 && "bg-ink/[.05]")}>
                <Column pct={(m.entro / top) * 100} className="bg-chart-in ring-[1.5px] ring-ink ring-inset" />
                <Column pct={(m.salio / top) * 100} className="bg-chart-out" />
              </div>
            ))}
          </div>
          <div role="group" aria-label="Elegir mes" className="absolute inset-x-0 top-0 -bottom-9 flex justify-around">
            {months.map((m) => (
              <button
                key={m.key}
                type="button"
                aria-pressed={m.key === at.key}
                onClick={() => setPicked(m.key)}
                className="flex max-w-24 min-w-0 flex-1 items-end justify-center rounded-sm pb-2"
              >
                <span className={cn("text-label leading-none", m.key === at.key ? "font-semibold text-ink" : "text-text-3")}>{m.label}</span>
                <span className="sr-only">
                  {` ${m.key.slice(0, 4)}: ${labels[0].toLowerCase()} ${formatMoney(m.entro)}, ${labels[1].toLowerCase()} ${formatMoney(m.salio)}`}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <p className="mt-11 text-label text-text-3">
        {AXIS_NOTE}.{months.length > 1 ? " Toca un mes para ver sus cifras." : ""}
      </p>
    </div>
  );
}

function Column({ pct, className }: { pct: number; className: string }) {
  return <span className={cn("w-full max-w-7 ", className)} style={{ height: `${pct}%` }} />;
}
