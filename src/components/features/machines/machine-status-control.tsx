"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { MachineStatus } from "@/lib/excaval/types";
import { StatusBadge, machineStatusIcon, machineStatusLabel, machineStatusTone } from "@/components/shared/status-badge";
import { useExcavalData } from "@/lib/excaval/data-context";
import { canWrite } from "@/lib/excaval/data";
import { MACHINE_STATUS_ORDER, StatusIcon } from "./status-icon";

const HINT: Record<MachineStatus, string> = {
  WORKING: "En una obra, genera plata",
  AVAILABLE: "Lista, sin obra asignada",
  MAINTENANCE: "Parada por mantenimiento",
};

/** Los 3 estados de la máquina, con lo que significa cada uno. */
export function MachineStatusControl({
  status,
  onChange,
  className,
}: {
  status: MachineStatus;
  onChange: (status: MachineStatus) => void;
  className?: string;
}) {
  const role = useExcavalData((d) => d.me.role);

  // El contador solo consulta: ve el estado, sin botones para cambiarlo.
  if (!canWrite(role)) {
    return (
      <div className={className}>
        <StatusBadge tone={machineStatusTone(status)} icon={machineStatusIcon(status)}>
          {machineStatusLabel(status)}
        </StatusBadge>
      </div>
    );
  }

  return (
    <div role="group" aria-label="Estado de la máquina" className={cn("flex flex-col gap-2", className)}>
      {MACHINE_STATUS_ORDER.map((s) => {
        const active = s === status;
        return (
          <button
            key={s}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(s)}
            className={cn(
              "flex min-h-16 items-center gap-3 rounded-md border px-3 py-2 text-left transition-colors duration-150",
              active ? "border-ink bg-accent-100 text-ink ring-1 ring-ink ring-inset" : "border-divider-strong bg-paper text-ink hover:bg-surface active:bg-surface-strong"
            )}
          >
            <StatusIcon status={s} />
            <span className="min-w-0 flex-1">
              <span className="block text-body font-semibold">{machineStatusLabel(s)}</span>
              <span className={cn("block text-meta", "text-text-2")}>
                {active && s === "WORKING" ? "Tócalo para cambiar de cliente u obra" : HINT[s]}
              </span>
            </span>
            {active ? <Check aria-hidden className="h-6 w-6 shrink-0" strokeWidth={2.6} /> : null}
          </button>
        );
      })}
    </div>
  );
}
