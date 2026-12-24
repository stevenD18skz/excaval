"use client";

import { AlertTriangle, Gauge } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormBody, FormHeader } from "@/components/features/forms/form-kit";
import { usePanel } from "@/components/features/anotar/panel-context";
import { FactList } from "@/components/shared/detail";
import { DetailMissing, DetailOverlay } from "@/components/shared/detail-overlay";
import { Plate } from "@/components/shared/plate";
import { SectionLabel } from "@/components/shared/section-label";
import { Segmented } from "@/components/shared/segmented";
import { machineStatusLabel } from "@/components/shared/status-badge";
import { useExcavalData } from "@/lib/excaval/data-context";
import type { Machine, MachineStatus } from "@/lib/excaval/types";
import { useUrlParams } from "@/lib/excaval/use-url-params";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { DocumentsTab, MachineIncidents, useDocAlerts } from "./machine-extras";
import { MachinePerformance } from "./machine-performance";
import { MachinePhotoUpload } from "./machine-photo-upload";
import { MachineStatusControl } from "./machine-status-control";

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
  const medidor = m.meterUnit === "km" ? "kilometraje" : "horómetro";

  function changeStatus(status: MachineStatus) {
    // Trabajar pide cliente y obra (también si ya trabaja: así se pasa a otra obra); el taller, motivo y días. Disponible borra la obra actual: se confirma.
    if (status === "WORKING") open({ kind: "trabajar", code: m.code });
    else if (status === "MAINTENANCE" && m.status !== "MAINTENANCE") open({ kind: "taller", code: m.code });
    else if (status === "AVAILABLE" && m.status !== "AVAILABLE") {
      open({
        kind: "confirmar",
        title: `¿${m.code} quedó disponible?`,
        text: m.status === "MAINTENANCE" ? "Se da por terminado el mantenimiento en curso." : `Deja de estar trabajando en ${m.location}.`,
        confirmLabel: "Sí, quedó disponible",
        onConfirm: () => actions.setMachineStatus(m.code, status, machineStatusLabel(status)),
      });
    }
  }

  return (
    <>
      <MachineIncidents machine={m} />
      <MachineStatusControl status={m.status} onChange={changeStatus} />
      <FactList
        items={[
          { label: "Ubicación", value: m.location },
          { label: "Cliente", value: m.client },
          { label: m.meterUnit === "km" ? "Kilometraje" : "Horómetro", value: m.hours },
          { label: "Último cambio", value: m.updated },
        ]}
      />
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
      <MachinePhotoUpload
        src={m.photo}
        alt={m.name}
        onUpload={(key) => void actions.setMachinePhoto(m.code, key)}
        className={m.photo ? "h-52 w-full" : "h-28 w-full"}
      />
      {m.specs.length > 0 ? (
        <div>
          <SectionLabel as="h3">Ficha técnica</SectionLabel>
          <FactList items={m.specs} />
        </div>
      ) : null}
    </>
  );
}
