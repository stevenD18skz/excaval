"use client";

import { cn } from "@/lib/utils";
import type { MachineStatus } from "@/lib/excaval/types";
import {
  StatusBadge,
  machineStatusIcon,
  machineStatusLabel,
  machineStatusTone,
} from "@/components/shared/status-badge";
import { useExcavalData } from "@/lib/excaval/data-context";
import { canWrite } from "@/lib/excaval/data";

const ORDER: MachineStatus[] = ["WORKING", "AVAILABLE", "MAINTENANCE"];

const HINT: Record<MachineStatus, string> = {
  WORKING: "genera plata",
  AVAILABLE: "sin obra",
  MAINTENANCE: "parada",
};

const DOT_VAR: Record<MachineStatus, string> = {
  WORKING: "var(--status-working)",
  AVAILABLE: "var(--status-available)",
  MAINTENANCE: "var(--status-maintenance)",
};

const TINT_VAR: Record<MachineStatus, string> = {
  WORKING: "var(--status-working-bg)",
  AVAILABLE: "var(--status-available-bg)",
  MAINTENANCE: "var(--status-maintenance-bg)",
};

const TEXT_VAR: Record<MachineStatus, string> = {
  WORKING: "var(--status-working-text)",
  AVAILABLE: "var(--status-available-text)",
  MAINTENANCE: "var(--status-maintenance-text)",
};

interface MachineStatusControlProps {
  status: MachineStatus;
  onChange: (status: MachineStatus) => void;
  /** "sheet": columna con hint, botones grandes (hoja móvil). "inline": fila compacta (tarjeta escritorio). */
  variant?: "sheet" | "inline";
  className?: string;
}

/** Los 3 botones de cambio de estado — un toque cambia el estado, sin confirmación. */
export function MachineStatusControl({
  status,
  onChange,
  variant = "sheet",
  className,
}: MachineStatusControlProps) {
  const isSheet = variant === "sheet";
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
    <div
      className={cn(
        isSheet ? "flex flex-col gap-2" : "flex flex-wrap gap-2 border-t border-divider pt-3",
        className
      )}
    >
      {ORDER.map((s) => {
        const active = s === status;
        const Icon = machineStatusIcon(s);
        return (
          <button
            key={s}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(s)}
            className={cn(
              "flex min-h-12 items-center border font-semibold",
              active && "border-2",
              isSheet
                ? "justify-between px-3 text-body"
                : "flex-1 justify-center gap-1.5 px-3 text-meta",
              !active && "border-border-control bg-paper text-text-2 hover:bg-surface"
            )}
            style={
              active
                ? {
                    backgroundColor: TINT_VAR[s],
                    borderColor: DOT_VAR[s],
                    color: TEXT_VAR[s],
                  }
                : undefined
            }
          >
            <span className="flex items-center gap-2">
              <Icon aria-hidden className="h-5 w-5 shrink-0" strokeWidth={1.8} />
              {machineStatusLabel(s)}
            </span>
            {isSheet ? <span className="text-meta font-normal">{HINT[s]}</span> : null}
          </button>
        );
      })}
    </div>
  );
}
