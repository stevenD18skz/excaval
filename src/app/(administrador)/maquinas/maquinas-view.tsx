"use client";

import Link from "next/link";
import { Calculator } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { Hero, type HeroTone } from "@/components/layout/hero";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { ChipFilter } from "@/components/shared/chip-filter";
import { Segmented } from "@/components/shared/segmented";
import { machineStatusLabel } from "@/components/shared/status-badge";
import { MachineDetailOverlay } from "@/components/features/machines/machine-detail-overlay";
import { MachineCard } from "@/components/features/machines/machine-card";
import { MachineResults } from "@/components/features/machines/machine-results";
import { MACHINE_STATUS_ORDER } from "@/components/features/machines/status-icon";
import { fleetCounts } from "@/lib/excaval/aggregates";
import { monthKey, today } from "@/lib/excaval/dates";
import { useExcavalData } from "@/lib/excaval/data-context";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { useUrlParams } from "@/lib/excaval/use-url-params";
import type { MachineStatus } from "@/lib/excaval/types";

const TONE: Record<MachineStatus, HeroTone> = { WORKING: "ok", AVAILABLE: "soon", MAINTENANCE: "loss" };

/** Máquinas: dónde está cada una y en qué estado. El estado se cambia en la misma tarjeta (D-052). */
export function MaquinasView() {
  const { params, href, set } = useUrlParams("/maquinas");
  const porHora = params.get("vista") === "hora";
  const filtro = MACHINE_STATUS_ORDER.find((s) => s === params.get("mfilter"));
  const machines = useExcavalData((d) => d.machines);
  const { canWrite } = useExcavalActions();
  const fleet = fleetCounts(machines);

  const cotizar = (className?: string) =>
    canWrite ? (
      <Button render={<Link href="/presupuesto" />} nativeButton={false} variant="outline" className={className}>
        <Calculator aria-hidden /> Cotizar un trabajo
      </Button>
    ) : null;

  const lista = MACHINE_STATUS_ORDER.filter((s) => !filtro || s === filtro).flatMap((s) => machines.filter((m) => m.status === s));

  return (
    <PageShell title="Máquinas" actions={cotizar()}>
      <Segmented
        band
        label="Vista de máquinas"
        value={porHora ? "hora" : "flota"}
        onChange={(v) => set({ vista: v === "hora" ? "hora" : null })}
        options={[
          { value: "flota", label: "Dónde están" },
          { value: "hora", label: "Cuánto dejan" },
        ]}
        className="lg:w-[420px]"
      />

      {porHora ? (
        <MachineResults month={monthKey(today())} />
      ) : machines.length === 0 ? (
        <EmptyState title="Todavía no hay máquinas" text="Pídele a quien administra el sistema que agregue la flota." />
      ) : (
        <>
          <Hero
            label="Trabajando hoy"
            value={`${fleet.WORKING} de ${machines.length}`}
            compact
            parts={MACHINE_STATUS_ORDER.map((s) => ({
              key: s,
              label: s === "AVAILABLE" ? "Disponibles" : machineStatusLabel(s),
              amount: fleet[s],
              value: fleet[s],
              tone: TONE[s],
            }))}
          />
          <ChipFilter
            label="Estado de las máquinas"
            value={filtro ?? "todas"}
            onChange={(v) => set({ mfilter: v === "todas" ? null : v })}
            options={[
              { value: "todas", label: "Todas", count: machines.length },
              ...MACHINE_STATUS_ORDER.map((s) => ({ value: s as string, label: machineStatusLabel(s), count: fleet[s] })),
            ]}
          />
          {lista.length > 0 ? (
            <ul className="cards [--card:440px]">
              {lista.map((m, i) => (
                <MachineCard key={m.code} machine={m} href={href({ maquina: m.code })} resultsHref={href({ maquina: m.code, mtab: "rendimiento" })} priority={i < 3} />
              ))}
            </ul>
          ) : (
            <EmptyState
              title={`Ninguna máquina: ${machineStatusLabel(filtro!).toLowerCase()}`}
              text="Quita el filtro para ver toda la flota."
              action={{ label: "Ver todas", onClick: () => set({ mfilter: null }) }}
            />
          )}
          {cotizar("w-full lg:hidden")}
        </>
      )}

      <MachineDetailOverlay code={params.get("maquina")} onClose={() => set({ maquina: null, mtab: null })} />
    </PageShell>
  );
}
