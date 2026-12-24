"use client";

import { useState } from "react";
import { formatShortDate, monthName } from "@/lib/excaval/dates";
import { formatMoney } from "@/lib/excaval/money";
import { niceScale, type DaySeries } from "@/lib/excaval/resultados";
import { AXIS_NOTE, Readout, YAxis } from "./chart-card";

/**
 * Lo que entró y lo que salió, sumando día por día. La línea sube en escalones:
 * la plata entra en un día, no de a poquitos. Se recorre con el dedo, el ratón
 * o las flechas; las cifras del día van arriba. Va siempre sobre negro.
 */
export function DayChart({ series }: { series: DaySeries }) {
  const { points, daysInMonth } = series;
  const last = points[points.length - 1];
  const [picked, setPicked] = useState<number | null>(null);
  const at = points[Math.min(picked ?? last.day, last.day) - 1];
  const { top, ticks } = niceScale(Math.max(last.entro, last.salio));

  const x = (day: number) => ((day - 1) / (daysInMonth - 1)) * 100;
  const y = (v: number) => 100 - (v / top) * 100;
  const path = (key: "entro" | "salio") =>
    points.map((p, i) => (i === 0 ? `M0 ${y(p[key])}` : `H${x(p.day)}V${y(p[key])}`)).join("");
  const month = last.date.slice(0, 7);
  const marks = [1, 8, 15, 22, daysInMonth];

  return (
    <div>
      <Readout
        when={`Del 1 al ${at.day} de ${monthName(month)}`}
        items={[
          { label: "Entró", value: formatMoney(at.entro), tone: "in" },
          { label: "Salió", value: formatMoney(at.salio), tone: "out" },
        ]}
      />
      <div className="mt-5 pl-9">
        <div className="chart-focus relative h-44 rounded-sm lg:h-52">
          <YAxis ticks={ticks} top={top} />
          <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
            <path d={`${path("entro")}V100H0Z`} fill="var(--chart-in)" opacity={0.16} />
            <path d={path("salio")} fill="none" stroke="var(--chart-out)" strokeWidth={2.5} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            <path d={path("entro")} fill="none" stroke="var(--chart-in)" strokeWidth={3.5} strokeLinejoin="miter" vectorEffect="non-scaling-stroke" />
          </svg>
          <span aria-hidden className="absolute inset-y-0 w-px bg-text-4" style={{ left: `${x(at.day)}%` }} />
          <Marker left={x(at.day)} top={y(at.salio)} className="bg-chart-out" />
          <Marker left={x(at.day)} top={y(at.entro)} className="bg-chart-in" />
          <input
            type="range"
            min={1}
            max={daysInMonth}
            value={at.day}
            onChange={(e) => setPicked(Math.min(Number(e.target.value), last.day))}
            aria-label={`Día de ${monthName(month)}`}
            aria-valuetext={`${formatShortDate(at.date)}: entró ${formatMoney(at.entro)}, salió ${formatMoney(at.salio)}`}
            className="chart-range"
          />
        </div>
        <div aria-hidden className="relative mt-2 h-5 text-label text-text-3">
          {marks.map((d) => (
            <span key={d} className="tabular absolute -translate-x-1/2" style={{ left: `${x(d)}%` }}>
              {d}
            </span>
          ))}
        </div>
      </div>
      <p className="mt-1 text-label text-text-3">
        {AXIS_NOTE}. Desliza para ver cada día.
      </p>
    </div>
  );
}

function Marker({ left, top, className }: { left: number; top: number; className: string }) {
  return (
    <span
      aria-hidden
      className={`absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 ring-2 ring-ink ${className}`}
      style={{ left: `${left}%`, top: `${top}%` }}
    />
  );
}
