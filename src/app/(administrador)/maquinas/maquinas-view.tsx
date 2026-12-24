"use client";

import Link from "next/link";
import { Calculator } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { Sign } from "@/components/layout/sign";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { FilterChip } from "@/components/shared/filter-chip";
import { ListGroup } from "@/components/shared/list";
import { Segmented } from "@/components/shared/segmented";
import { machineStatusLabel } from "@/components/shared/status-badge";
import { CompareByHour } from "@/components/features/machines/machine-extras";
import { MachineDetailOverlay } from "@/components/features/machines/machine-detail-overlay";
import { MachineRow } from "@/components/features/machines/machine-row";
import { MACHINE_STATUS_ORDER } from "@/components/features/machines/status-icon";
import { fleetCounts } from "@/lib/excaval/aggregates";
import { useExcavalData } from "@/lib/excaval/data-context";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { useUrlParams } from "@/lib/excaval/use-url-params";
import { cn } from "@/lib/utils";

/** Máquinas: dónde está cada una, agrupadas por estado. Cambiar el estado, en su ficha. */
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

  const grupos = MACHINE_STATUS_ORDER.filter((s) => !filtro || s === filtro).map((status) => ({
    status,
    list: machines.filter((m) => m.status === status),
  }));

  return (
    <PageShell
      title="Máquinas"
      actions={cotizar()}
      sign={
        <Sign
          label="Trabajando hoy"
          value={`${fleet.WORKING} de ${machines.length}`}
          rows={[
            { label: "Disponibles", value: fleet.AVAILABLE },
            { label: "En taller", value: fleet.MAINTENANCE },
          ]}
        />
      }
    >
      <Segmented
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
        <CompareByHour />
      ) : machines.length === 0 ? (
        <EmptyState title="Todavía no hay máquinas" text="Pídele a quien administra el sistema que agregue la flota." />
      ) : (
        <>
          {filtro ? <FilterChip label={machineStatusLabel(filtro)} onClear={() => set({ mfilter: null })} /> : null}
          <div className={cn("flex flex-col gap-6 lg:items-start", !filtro && "lg:grid lg:grid-cols-3")}>
            {grupos.map(({ status, list }) =>
              list.length > 0 ? (
                <ListGroup key={status} title={machineStatusLabel(status)} meta={String(list.length)}>
                  {list.map((m) => (
                    <MachineRow key={m.code} machine={m} href={href({ maquina: m.code })} />
                  ))}
                </ListGroup>
              ) : filtro ? (
                <EmptyState
                  key={status}
                  title={`Ninguna máquina: ${machineStatusLabel(status).toLowerCase()}`}
                  text="Quita el filtro para ver toda la flota."
                  action={{ label: "Ver todas", onClick: () => set({ mfilter: null }) }}
                />
              ) : null
            )}
          </div>
          {cotizar("w-full lg:hidden")}
        </>
      )}

      <MachineDetailOverlay code={params.get("maquina")} onClose={() => set({ maquina: null, mtab: null })} />
    </PageShell>
  );
}
