"use client";

import { AlertTriangle, Clock3, Gauge } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormBody, FormHeader } from "@/components/features/forms/form-kit";
import { usePanel } from "@/components/features/anotar/panel-context";
import { ExcavalIcon } from "@/components/icons/excaval-icon";
import { DetailColumn, DetailColumns, FactList, FactTiles } from "@/components/shared/detail";
import { DetailMissing, DetailOverlay } from "@/components/shared/detail-overlay";
import { Plate } from "@/components/shared/plate";
import { SectionLabel } from "@/components/shared/section-label";
import { Segmented } from "@/components/shared/segmented";
import { TrafficLight } from "@/components/shared/traffic-light";
import { useExcavalData } from "@/lib/excaval/data-context";
import type { Machine } from "@/lib/excaval/types";
import { useUrlParams } from "@/lib/excaval/use-url-params";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { DocumentsTab, MachineIncidents, useDocAlerts } from "./machine-extras";
import { MachinePerformance } from "./machine-performance";
import { MachinePhotoUpload } from "./machine-photo-upload";
import { MachineStatusControl } from "./machine-status-control";
import { MeterGauge } from "./meter-gauge";
import { PapersStrip } from "./papers";
import { useChangeMachineStatus } from "./use-machine-status";

type Tab = "estado" | "rendimiento" | "documentos";

/** Ficha de una máquina (`?maquina=`): estado, lo que deja y sus documentos. */
export function MachineDetailOverlay({ code, onClose }: { code: string | null; onClose: () => void }) {
  return (
    <DetailOverlay open={!!code} onClose={onClose}>
      {code ? <MachineDetail key={code} code={code} onClose={onClose} /> : null}
    </DetailOverlay>
  );
}

function MachineDetail({ code, onClose }: { code: string; onClose: () => void }) {
  const machine = useExcavalData((d) => d.machines.find((m) => m.code === code));
  // La pestaña vive en la dirección: así se conserva al volver de un formulario.
  const { params, set } = useUrlParams("/maquinas");
  const mtab = params.get("mtab");
  const tab: Tab = mtab === "rendimiento" || mtab === "documentos" ? mtab : "estado";
  const { urgentes } = useDocAlerts(code);

  if (!machine) {
    return (
      <DetailMissing
        title="Máquina"
        text={`No encontramos una máquina con la placa ${code}.`}
        action="Ver todas las máquinas"
        onAction={onClose}
      />
    );
  }

  return (
    <>
      <FormHeader leading={<Plate size="lg">{machine.code}</Plate>} title={machine.name} subtitle={machine.type} />
      <FormBody ground={tab !== "estado"}>
        <Segmented
          label="Sección de la ficha"
          value={tab}
          onChange={(v) => set({ mtab: v === "estado" ? null : v })}
          options={[
            { value: "estado", label: "Estado" },
            { value: "rendimiento", label: "Cuánto deja" },
            { value: "documentos", label: "Papeles", count: urgentes.length || undefined },
          ]}
        />
        {tab === "documentos" ? <DocumentsTab machine={machine} /> : tab === "rendimiento" ? <MachinePerformance machine={machine} /> : <Estado machine={machine} />}
      </FormBody>
    </>
  );
}

function Estado({ machine: m }: { machine: Machine }) {
  const actions = useExcavalActions();
  const { open } = usePanel();
  const changeStatus = useChangeMachineStatus();
  const { href } = useUrlParams("/maquinas");
  const medidor = m.meterUnit === "km" ? "kilometraje" : "horómetro";

  return (
    <DetailColumns>
      <DetailColumn>
        <div className="flex h-48 overflow-hidden rounded-lg sm:h-64 lg:h-72">
          <MachinePhotoUpload machine={m} onUpload={(key) => void actions.setMachinePhoto(m.code, key)} className="min-w-0 flex-1 [&>div]:rounded-none" />
          <TrafficLight status={m.status} size="lg" className="rounded-none px-3" />
        </div>
        <MachineStatusControl status={m.status} onChange={(s) => changeStatus(m, s)} />
        <section className="rounded-lg p-4 shadow-card">
          <MeterGauge machine={m} />
          {actions.canWrite ? (
            <Button type="button" variant="outline" className="mt-3 w-full" onClick={() => open({ kind: "horometro", code: m.code })}>
              <Gauge aria-hidden /> Anotar {medidor}
            </Button>
          ) : null}
        </section>
      </DetailColumn>
      <DetailColumn>
        <MachineIncidents machine={m} />
        <FactTiles
          items={[
            { icon: <ExcavalIcon name="obra" />, label: "Ubicación", value: m.location },
            { icon: <ExcavalIcon name="clientes" />, label: "Cliente", value: m.client },
            { icon: <Clock3 aria-hidden />, label: "Último cambio", value: m.updated, wide: true },
          ]}
        />
        <section className="flex flex-col gap-2">
          <SectionLabel as="h3">Papeles</SectionLabel>
          <PapersStrip machine={m} href={href({ mtab: "documentos" })} />
        </section>
        {actions.canWrite ? (
          <Button type="button" variant="outline" onClick={() => open({ kind: "novedad", code: m.code })}>
            <AlertTriangle aria-hidden /> Reportar novedad
          </Button>
        ) : null}
        {m.specs.length > 0 ? (
          <section>
            <SectionLabel as="h3">Ficha técnica</SectionLabel>
            <FactList items={m.specs} />
          </section>
        ) : null}
      </DetailColumn>
    </DetailColumns>
  );
}
