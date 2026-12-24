"use client";

import { useState } from "react";
import { Hero } from "@/components/layout/hero";
import { ChartCard } from "@/components/shared/charts/chart-card";
import { DivergingBars } from "@/components/shared/charts/bars";
import { ChipFilter } from "@/components/shared/chip-filter";
import { EmptyState } from "@/components/shared/empty-state";
import { MachineGlyph, machineShape } from "@/components/icons/excaval-icon";
import { ListGroup, ListRow } from "@/components/shared/list";
import { Plate } from "@/components/shared/plate";
import { useExcavalData } from "@/lib/excaval/data-context";
import { monthName, type MonthKey } from "@/lib/excaval/dates";
import { formatMoney, formatSigned } from "@/lib/excaval/money";
import { hourStats, periodRange, type Periodo } from "@/lib/excaval/rendimiento";

const horas = (n: number) => n.toLocaleString("es-CO", { maximumFractionDigits: 1 });

export const PERIODOS: { value: Periodo; label: (month: MonthKey) => string }[] = [
  { value: "mes", label: (m) => monthName(m).replace(/^./, (c) => c.toUpperCase()) },
  { value: "trimestre", label: () => "Últimos 3 meses" },
  { value: "todo", label: () => "Desde el inicio" },
];

export function periodoTexto(periodo: Periodo, month: MonthKey): string {
  return periodo === "mes" ? `en ${monthName(month)}` : periodo === "trimestre" ? "en 3 meses" : "desde el inicio";
}

/** Cuánto deja cada máquina (D-050): en total o por hora, de la que más deja a la que más pierde. */
export function MachineResults({ month }: { month: MonthKey }) {
  const machines = useExcavalData((d) => d.machines);
  const invoices = useExcavalData((d) => d.invoices);
  const expenses = useExcavalData((d) => d.expenses);
  const readings = useExcavalData((d) => d.readings);
  const [periodo, setPeriodo] = useState<Periodo>("mes");

  const { start, end } = periodRange(month, periodo);
  const rows = machines
    .map((m) => ({ m, s: hourStats(m.code, readings, invoices, expenses, start, end) }))
    .sort((a, b) => b.s.neta - a.s.neta);
  const activas = rows.filter((r) => r.s.ingresos > 0 || r.s.egresos > 0);
  const sinPlata = rows.filter((r) => r.s.ingresos === 0 && r.s.egresos === 0);
  // Trabajó y no hay ni una factura: o falta cobrarla o falta anotarle la máquina (D-053).
  const sinFacturar = rows.filter((r) => r.s.ingresos === 0 && (r.s.worked ?? 0) > 0);
  const quietas = sinPlata.filter((r) => !sinFacturar.includes(r));
  const facturo = activas.reduce((a, r) => a + r.s.ingresos, 0);
  const gasto = activas.reduce((a, r) => a + r.s.egresos, 0);
  const neta = facturo - gasto;
  const texto = periodoTexto(periodo, month);
  const ficha = (code: string) => `/maquinas?maquina=${code}&mtab=rendimiento`;

  const porHora = [
    { unit: "h", titulo: "Por cada hora trabajada", sufijo: "h" },
    { unit: "km", titulo: "Por cada kilómetro, volquetas", sufijo: "km" },
  ]
    .map((g) => ({
      ...g,
      items: activas.filter((r) => r.s.perUnit !== null && (r.m.meterUnit ?? "h") === g.unit).sort((a, b) => b.s.perUnit! - a.s.perUnit!),
    }))
    .filter((g) => g.items.length > 0);

  const trabajaronSinFacturar =
    sinFacturar.length > 0 ? (
      <ListGroup title="Trabajaron sin facturar" meta={String(sinFacturar.length)}>
        {sinFacturar.map(({ m, s }) => (
          <ListRow
            key={m.code}
            href={ficha(m.code)}
            leading={
              <span className="flex w-16 flex-col items-center gap-1">
                <MachineGlyph shape={machineShape(m)} className="h-8 w-13" />
                <Plate>{m.code}</Plate>
              </span>
            }
            title={m.name}
            sub={`${m.meterUnit === "km" ? "Recorrió" : "Trabajó"} ${horas(s.worked!)} ${m.meterUnit ?? "h"}`}
            note={`Sin factura ${texto}`}
            noteTone="warn"
          />
        ))}
      </ListGroup>
    ) : null;

  return (
    <>
      <ChipFilter
        band
        label="Periodo"
        value={periodo}
        onChange={(v) => setPeriodo(v as Periodo)}
        options={PERIODOS.map((p) => ({ value: p.value, label: p.label(month) }))}
      />
      {activas.length === 0 ? (
        <>
          <EmptyState
            title={`Sin movimientos de máquinas ${texto}`}
            text="Cuando anotes una factura o un gasto y elijas la máquina, aquí verás cuánto deja cada una."
          />
          {trabajaronSinFacturar}
        </>
      ) : (
        <>
          <Hero
            label={`${neta >= 0 ? "Dejaron las máquinas" : "Perdieron las máquinas"} ${texto}`}
            value={formatSigned(neta)}
            sub="Sin contar sueldos ni gastos de oficina."
            parts={[
              { key: "in", label: "Facturaron", amount: facturo, value: formatMoney(facturo), tone: "in" },
              { key: "out", label: "Gastaron", amount: gasto, value: formatMoney(gasto), tone: "out" },
            ]}
          />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start 3xl:grid-cols-3">
            <ChartCard title="Cuánto dejó cada máquina">
              <p className="mb-2 text-meta text-text-3">
                Lo que facturó menos lo que gastó. A la izquierda de la línea, gastó más de lo que facturó. Toca una para ver su detalle.
              </p>
              <DivergingBars
                items={activas.map(({ m, s }) => ({
                  key: m.code,
                  href: ficha(m.code),
                  leading: <Plate>{m.code}</Plate>,
                  title: m.name,
                  amount: s.neta,
                  value: formatSigned(s.neta),
                  left: `Facturó ${formatMoney(s.ingresos)}`,
                  right: `Gastó ${formatMoney(s.egresos)}`,
                }))}
              />
            </ChartCard>
            <div className="flex min-w-0 flex-col gap-6">
              {porHora.map((g) => (
                <ChartCard key={g.unit} title={g.titulo}>
                  <DivergingBars
                    items={g.items.map(({ m, s }) => ({
                      key: m.code,
                      href: ficha(m.code),
                      leading: <Plate>{m.code}</Plate>,
                      title: m.name,
                      amount: s.perUnit!,
                      value: `${formatSigned(s.perUnit!)}/${g.unit}`,
                      left: g.unit === "km" ? `Recorrió ${horas(s.worked!)} km` : `Trabajó ${horas(s.worked!)} h`,
                    }))}
                  />
                </ChartCard>
              ))}
              {porHora.length === 0 ? (
                <EmptyState title="Faltan lecturas del horómetro" text="Con dos lecturas por máquina ya se puede ver cuánto deja por hora." />
              ) : null}
            </div>
            {trabajaronSinFacturar}
          </div>
          {quietas.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5 px-1 text-meta text-text-2">
              <span className="mr-1">Sin movimientos {texto}:</span>
              {quietas.map(({ m }) => (
                <Plate key={m.code}>{m.code}</Plate>
              ))}
            </div>
          ) : null}
        </>
      )}
    </>
  );
}
