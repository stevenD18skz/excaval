"use client";

import { createElement } from "react";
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

const ACTIVE: Record<MachineStatus, string> = {
  WORKING: "border-status-working bg-status-working-bg text-status-working-text ring-status-working",
  AVAILABLE: "border-accent-700 bg-status-available-bg text-status-available-text ring-accent-700",
  MAINTENANCE: "border-status-maintenance bg-status-maintenance-bg text-status-maintenance-text ring-status-maintenance",
};

/** Los 3 estados de la máquina. `inline`: en una fila, dentro de la tarjeta; si no, con lo que significa cada uno. */
export function MachineStatusControl({
  status,
  onChange,
  inline = false,
  label = "Estado de la máquina",
  className,
}: {
  status: MachineStatus;
  onChange: (status: MachineStatus) => void;
  inline?: boolean;
  /** Nombre del grupo para lectores de pantalla. */
  label?: string;
  className?: string;
}) {
  const role = useExcavalData((d) => d.me.role);

  // El contador solo consulta: ve el estado, sin botones para cambiarlo.
  if (!canWrite(role)) {
    return inline ? null : (
      <div className={className}>
        <StatusBadge tone={machineStatusTone(status)} icon={machineStatusIcon(status)}>
          {machineStatusLabel(status)}
        </StatusBadge>
      </div>
    );
  }

  return (
    <div role="group" aria-label={label} className={cn(inline ? "grid grid-cols-3 gap-2" : "flex flex-col gap-2", className)}>
      {MACHINE_STATUS_ORDER.map((s) => {
        const active = s === status;
        return (
          <button
            key={s}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(s)}
            className={cn(
              "flex items-center rounded-md border transition-colors duration-150",
              inline
                ? "min-h-14 flex-col justify-center gap-0.5 px-1 py-1.5 text-meta font-semibold @md:min-h-12 @md:flex-row @md:gap-2 @md:px-2"
                : "min-h-16 gap-3 px-3 py-2 text-left",
              active ? cn(ACTIVE[s], "ring-1 ring-inset") : "border-border-control bg-paper text-ink hover:bg-surface active:bg-surface-strong"
            )}
          >
            {inline ? (
              <>
                {createElement(machineStatusIcon(s), { "aria-hidden": true, className: "h-5 w-5 shrink-0", strokeWidth: 2 })}
                {machineStatusLabel(s)}
              </>
            ) : (
              <>
                <StatusIcon status={s} />
                <span className="min-w-0 flex-1">
                  <span className="block text-body font-semibold">{machineStatusLabel(s)}</span>
                  <span className={cn("block text-meta", !active && "text-text-2")}>
                    {active && s === "WORKING" ? "Tócalo para cambiar de cliente u obra" : HINT[s]}
                  </span>
                </span>
                {active ? <Check aria-hidden className="h-6 w-6 shrink-0" strokeWidth={2.6} /> : null}
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}
