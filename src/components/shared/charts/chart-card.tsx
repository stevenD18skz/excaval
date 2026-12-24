import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Superficie de una gráfica: el título dice qué se mira; `action` lleva al detalle. */
export function ChartCard({ title, action, children, dark = false, className }: { title: ReactNode; action?: ReactNode; children: ReactNode; dark?: boolean; className?: string }) {
  return (
    <section className={cn("min-w-0 rounded-lg p-4 lg:p-5", dark ? "on-ink bg-ink text-paper" : "bg-paper shadow-card", className)}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-figure leading-tight font-bold text-text">{title}</h2>
        {action}
      </div>
      <div className="mt-3">{children}</div>
    </section>
  );
}

const DOT = { in: "bg-chart-in ring-1 ring-ink ring-inset", out: "bg-chart-out", loss: "bg-chart-loss" } as const;

/** Las cifras del punto elegido: hacen de leyenda y se leen sin tapar la gráfica con el dedo. */
export function Readout({ when, items }: { when: ReactNode; items: { label: string; value: ReactNode; tone: keyof typeof DOT }[] }) {
  return (
    <div>
      <p className="text-meta text-text-3">{when}</p>
      <dl className="mt-1 grid grid-cols-2 gap-3">
        {items.map((i) => (
          <div key={i.label} className="min-w-0">
            <dt className="flex items-center gap-2 text-meta text-text-2">
              <span aria-hidden className={cn("h-3 w-3 shrink-0", DOT[i.tone])} />
              {i.label}
            </dt>
            <dd className="tabular font-heading text-figure leading-tight font-bold whitespace-nowrap text-text">{i.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

const enMillones = (n: number) => (n / 1e6).toLocaleString("es-CO", { maximumFractionDigits: 1 });

/** Marcas del eje: la línea va detrás de los datos y el número, en millones. */
export function YAxis({ ticks, top }: { ticks: number[]; top: number }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {ticks.map((t) => (
        <div key={t} className={cn("absolute inset-x-0 border-t", t === 0 ? "border-text-4" : "border-divider")} style={{ bottom: `${(t / top) * 100}%` }}>
          <span className="tabular absolute right-full mr-2 -translate-y-1/2 text-label leading-none text-text-3">{enMillones(t)}</span>
        </div>
      ))}
    </div>
  );
}

export const AXIS_NOTE = "Eje en millones de pesos";
