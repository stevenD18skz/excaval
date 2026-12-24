"use client";

import { usePanel } from "@/components/features/anotar/panel-context";
import { machineStatusLabel } from "@/components/shared/status-badge";
import type { Machine, MachineStatus } from "@/lib/excaval/types";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";

/** Cambiar el estado de una máquina, igual desde la tarjeta y desde la ficha. */
export function useChangeMachineStatus() {
  const actions = useExcavalActions();
  const { open } = usePanel();

  return (m: Machine, status: MachineStatus) => {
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
  };
}
