"use client";

import { AlertTriangle, Building2, Clock3, Gauge, MapPin, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormBody, FormHeader } from "@/components/features/forms/form-kit";
import { usePanel } from "@/components/features/anotar/panel-context";
import { FactList } from "@/components/shared/detail";
import { DetailMissing, DetailOverlay } from "@/components/shared/detail-overlay";
import { Plate } from "@/components/shared/plate";
import { SectionLabel } from "@/components/shared/section-label";
import { Segmented } from "@/components/shared/segmented";
import { TrafficLight } from "@/components/shared/traffic-light";
import { useExcavalData } from "@/lib/excaval/data-context";
import type { Machine } from "@/lib/excaval/types";
import { useUrlParams } from "@/lib/excaval/use-url-params";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { DocumentsTab, MachineIncidents, useDocAlerts, useMeterText } from "./machine-extras";
import { MachinePerformance } from "./machine-performance";
import { MachinePhotoUpload } from "./machine-photo-upload";
import { MachineStatusControl } from "./machine-status-control";
import { useChangeMachineStatus } from "./use-machine-status";

type Tab = "estado" | "rendimiento" | "documentos";

/** Ficha de una máquina (`?maquina=`): estado, lo que deja y sus documentos. */
export function MachineDetailOverlay({ code, onClose }: { code: string | null; onClose: () => void }) {
  return (
    <DetailOverlay open={!!code} onClose={onClose} wide>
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
  const meter = useMeterText(m);
  const medidor = m.meterUnit === "km" ? "kilometraje" : "horómetro";

  return (
    <>
      <MachineIncidents machine={m} />
      <div className="flex h-44 gap-2 sm:h-60">
        <MachinePhotoUpload src={m.photo} alt={m.name} onUpload={(key) => void actions.setMachinePhoto(m.code, key)} className="min-w-0 flex-1" />
        <TrafficLight status={m.status} size="lg" />
      </div>
      <MachineStatusControl status={m.status} onChange={(s) => changeStatus(m, s)} />
      <dl className="grid gap-2 sm:grid-cols-2">
        <Info icon={MapPin} label="Ubicación" value={m.location} />
        <Info icon={Building2} label="Cliente" value={m.client} />
        <Info icon={Gauge} label={m.meterUnit === "km" ? "Kilometraje" : "Horómetro"} value={meter.replace(/^\S+ /, "")} />
        <Info icon={Clock3} label="Último cambio" value={m.updated} />
      </dl>
      {actions.canWrite ? (
        <div className="grid gap-2 sm:grid-cols-2">
          <Button type="button" variant="outline" onClick={() => open({ kind: "horometro", code: m.code })}>
            <Gauge aria-hidden /> Anotar {medidor}
          </Button>
          <Button type="button" variant="outline" onClick={() => open({ kind: "novedad", code: m.code })}>
            <AlertTriangle aria-hidden /> Reportar novedad
          </Button>
        </div>
      ) : null}
      {m.specs.length > 0 ? (
        <div>
          <SectionLabel as="h3">Ficha técnica</SectionLabel>
          <FactList items={m.specs} />
        </div>
      ) : null}
    </>
  );
}

function Info({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  if (!value) return null;
  return (
    <div className="min-w-0 rounded-lg bg-surface p-3">
      <dt className="flex items-center gap-2 text-label text-text-2">
        <Icon aria-hidden className="h-5 w-5 shrink-0" /> {label}
      </dt>
      <dd className="pl-7 text-body font-semibold text-ink">{value}</dd>
    </div>
  );
}
