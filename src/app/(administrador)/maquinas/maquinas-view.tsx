"use client";

import Link from "@/components/shared/enlace";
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
import { addDays, monthKey, today } from "@/lib/excaval/dates";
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
  const documents = useExcavalData((d) => d.documents);
  const incidents = useExcavalData((d) => d.incidents);
  const limite = addDays(today(), 30);
  // Con algo por atender: un papel vencido o por vencer en 30 días, o una novedad sin resolver.
  const conAlertas = machines.filter(
    (m) => documents.some((x) => x.machineCode === m.code && !x.replaced && x.expiresOn <= limite) || incidents.some((x) => x.machineCode === m.code && !x.resolved)
  );
  const soloAlertas = params.get("mfilter") === "alertas";

  const cotizar = (className?: string) =>
    canWrite ? (
      <Button render={<Link href="/presupuesto" />} nativeButton={false} variant="outline" className={className}>
        <Calculator aria-hidden /> Cotizar un trabajo
      </Button>
    ) : null;

  const lista = MACHINE_STATUS_ORDER.filter((s) => !filtro || s === filtro).flatMap((s) => (soloAlertas ? conAlertas : machines).filter((m) => m.status === s));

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
              active: filtro === s,
              onClick: () => set({ mfilter: filtro === s ? null : s }),
            }))}
            partsLabel="Filtrar por estado"
          />
          <ChipFilter
            label="Mostrar"
            value={soloAlertas ? "alertas" : (filtro ?? "todas")}
            onChange={(v) => set({ mfilter: v === "todas" ? null : v })}
            options={[
              { value: "todas", label: "Todas", count: machines.length },
              { value: "alertas", label: "Con alertas", count: conAlertas.length },
            ]}
          />
          {lista.length > 0 ? (
            <ul className="cards [--card:400px]">
              {lista.map((m, i) => (
                <MachineCard key={m.code} machine={m} href={href({ maquina: m.code })} resultsHref={href({ maquina: m.code, mtab: "rendimiento" })} papersHref={href({ maquina: m.code, mtab: "documentos" })} priority={i < 3} />
              ))}
            </ul>
          ) : (
            <EmptyState
              title={filtro ? `Ninguna máquina: ${machineStatusLabel(filtro).toLowerCase()}` : "Ninguna máquina con alertas"}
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
