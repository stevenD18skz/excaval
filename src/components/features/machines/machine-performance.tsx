"use client";

import { useState } from "react";
import { Gauge } from "lucide-react";
import { Hero } from "@/components/layout/hero";
import { Button } from "@/components/ui/button";
import { usePanel } from "@/components/features/anotar/panel-context";
import { PairBars, RankBars } from "@/components/shared/charts/bars";
import { ChartCard } from "@/components/shared/charts/chart-card";
import { MonthColumns } from "@/components/shared/charts/month-columns";
import { CategoryIcon } from "@/components/shared/category-icon";
import { ChipFilter } from "@/components/shared/chip-filter";
import { CollapsibleGroup, ListGroup, ListRow } from "@/components/shared/list";
import { StatusBadge } from "@/components/shared/status-badge";
import { expenseBreakdown, machineMovements } from "@/lib/excaval/aggregates";
import { canWrite } from "@/lib/excaval/data";
import { useExcavalData } from "@/lib/excaval/data-context";
import { formatShortDate, monthKey, today } from "@/lib/excaval/dates";
import { formatMoney, formatSigned } from "@/lib/excaval/money";
import { hourStats, periodRange, type Periodo } from "@/lib/excaval/rendimiento";
import { machineMonthSeries } from "@/lib/excaval/resultados";
import type { Machine } from "@/lib/excaval/types";
import { PERIODOS, periodoTexto } from "./machine-results";

const fmt = (n: number) => n.toLocaleString("es-CO", { maximumFractionDigits: 1 });

/** Cómo le ha ido a una máquina: cuánto deja, mes a mes, por hora y en qué se le va la plata. */
export function MachinePerformance({ machine: m }: { machine: Machine }) {
  const invoices = useExcavalData((d) => d.invoices);
  const expenses = useExcavalData((d) => d.expenses);
  const allReadings = useExcavalData((d) => d.readings);
  const records = useExcavalData((d) => d.maintenanceRecords.filter((r) => r.machineCode === m.code));
  const [periodo, setPeriodo] = useState<Periodo>("mes");

  const mes = monthKey(today());
  const { start, end } = periodRange(mes, periodo);
  const s = hourStats(m.code, allReadings, invoices, expenses, start, end);
  const gastos = expenses.filter((e) => e.machine === m.code && e.date >= start && e.date < end);
  const meses = machineMonthSeries(m.code, mes, 6, invoices, expenses);
  const movements = machineMovements(m.code, invoices, expenses);
  const texto = periodoTexto(periodo, mes);
  const sinNada = s.ingresos === 0 && s.egresos === 0;

  return (
    <>
      <ChipFilter
        label="Periodo"
        value={periodo}
        onChange={(v) => setPeriodo(v as Periodo)}
        options={PERIODOS.map((p) => ({ value: p.value, label: p.label(mes) }))}
      />
      <Hero
        boxed
        label={sinNada ? `Sin movimientos ${texto}` : `${s.neta >= 0 ? "Dejó" : "Perdió"} ${texto}`}
        value={formatSigned(s.neta)}
        sub={sinNada ? "No tiene facturas ni gastos en este periodo." : "Lo que facturó menos lo que gastó. No incluye el sueldo del operario."}
      />
      {sinNada ? null : (
        <ChartCard title="Facturó y gastó">
          <PairBars
            items={[
              { label: "Facturó", amount: s.ingresos, value: formatMoney(s.ingresos), tone: "in" },
              { label: "Gastó", amount: s.egresos, value: formatMoney(s.egresos), tone: "out" },
            ]}
          />
        </ChartCard>
      )}
      <PerHour machine={m} stats={s} texto={texto} />
      {meses.length > 0 ? (
        <ChartCard title="Mes a mes">
          <MonthColumns months={meses} labels={["Facturó", "Gastó"]} />
        </ChartCard>
      ) : null}
      {gastos.length > 0 ? (
        <ChartCard title={`En qué gastó ${texto}`}>
          <RankBars
            tone="out"
            items={expenseBreakdown(gastos).map((b) => ({
              key: b.cat,
              icon: <CategoryIcon kind={b.cat} className="h-10 w-10" />,
              label: b.label,
              amount: b.amount,
              value: formatMoney(b.amount),
              note: `${b.pct}%`,
            }))}
          />
        </ChartCard>
      ) : null}
      <Readings machine={m} />
      {records.length > 0 ? (
        <ListGroup title="Mantenimientos">
          {records.map((r) => (
            <ListRow
              key={r.id}
              title={r.reason}
              sub={`Desde el ${formatShortDate(r.startDate)}, ${r.estimatedDays} días estimados`}
              note={r.status === "EN_CURSO" ? <StatusBadge tone="maintenance">En curso</StatusBadge> : undefined}
              amount={r.cost > 0 ? formatMoney(r.cost) : undefined}
            />
          ))}
        </ListGroup>
      ) : null}
      <CollapsibleGroup
        title="Movimientos"
        meta={String(movements.length)}
        items={movements.map((mv) => (
          <ListRow
            key={mv.id}
            leading={<CategoryIcon kind={mv.icon} />}
            title={mv.title}
            sub={mv.sub}
            amount={formatSigned(mv.kind === "income" ? mv.amount : -mv.amount)}
            amountClassName={mv.kind === "income" ? "text-status-working-text" : undefined}
          />
        ))}
      />
    </>
  );
}

function PerHour({ machine, stats: s, texto }: { machine: Machine; stats: ReturnType<typeof hourStats>; texto: string }) {
  const km = machine.meterUnit === "km";
  const cada = km ? "kilómetro" : "hora";
  if (s.perUnit === null) {
    return (
      <div className="rounded-lg bg-status-available-bg p-4">
        <p className="text-body font-semibold text-ink">
          {s.worked === 0 ? `No avanzó ${texto}` : `Todavía no se sabe cuánto deja por ${cada}`}
        </p>
        <p className="mt-0.5 text-meta text-text-2">
          {s.worked === 0
            ? `El ${km ? "kilometraje" : "horómetro"} no se movió en este periodo.`
            : `Faltan lecturas del ${km ? "kilometraje" : "horómetro"} ${texto}. Se necesitan al menos dos.`}
        </p>
      </div>
    );
  }
  const datos = [
    { label: km ? "Recorrió" : "Trabajó", value: `${fmt(s.worked!)} ${km ? "km" : "h"}` },
    { label: `${s.perUnit >= 0 ? "Deja" : "Pierde"} por ${cada}`, value: formatMoney(Math.abs(s.perUnit)) },
    { label: `Factura por ${cada}`, value: formatMoney(s.ingresoPorUnidad!) },
    { label: `Gasta por ${cada}`, value: formatMoney(s.costoPorUnidad!) },
  ];
  return (
    <ChartCard title={`Por cada ${cada}`}>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-4">
        {datos.map((d) => (
          <div key={d.label}>
            <dt className="text-meta text-text-3">{d.label}</dt>
            <dd className="tabular text-section font-semibold whitespace-nowrap text-ink">{d.value}</dd>
          </div>
        ))}
      </dl>
    </ChartCard>
  );
}

function Readings({ machine }: { machine: Machine }) {
  const readings = useExcavalData((d) => d.readings);
  const role = useExcavalData((d) => d.me.role);
  const { open } = usePanel();
  const unit = machine.meterUnit ?? "h";
  const todas = readings.filter((r) => r.machineCode === machine.code).sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div>
      <ListGroup title="Últimas lecturas">
        {todas.length === 0 ? <ListRow title="Todavía no hay lecturas" className="min-h-14 items-center" /> : null}
        {todas.slice(0, 3).map((r, i) => {
          const prev = todas[i + 1];
          return (
            <ListRow
              key={r.date}
              title={`${fmt(r.reading)} ${unit}`}
              sub={`${formatShortDate(r.date)}, ${r.by}`}
              amount={prev ? `+ ${fmt(r.reading - prev.reading)} ${unit}` : undefined}
            />
          );
        })}
      </ListGroup>
      {canWrite(role) ? (
        <Button type="button" variant="outline" className="mt-2.5 w-full" onClick={() => open({ kind: "horometro", code: machine.code })}>
          <Gauge aria-hidden /> Anotar {unit === "km" ? "kilometraje" : "horómetro"}
        </Button>
      ) : null}
    </div>
  );
}
