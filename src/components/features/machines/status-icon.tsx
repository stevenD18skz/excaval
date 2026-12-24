import { createElement } from "react";
import { cn } from "@/lib/utils";
import { machineStatusIcon } from "@/components/shared/status-badge";
import type { MachineStatus } from "@/lib/excaval/types";

export const MACHINE_STATUS_ORDER: MachineStatus[] = ["WORKING", "AVAILABLE", "MAINTENANCE"];

const BOX: Record<MachineStatus, string> = {
  WORKING: "bg-status-working-bg text-status-working-text",
  AVAILABLE: "bg-status-available-bg text-status-available-text",
  MAINTENANCE: "bg-status-maintenance-bg text-status-maintenance-text",
};

/** Línea de color arriba de la tarjeta, según el estado. */
export const MACHINE_STATUS_TOP: Record<MachineStatus, string> = {
  WORKING: "border-t-status-working",
  AVAILABLE: "border-t-accent-500",
  MAINTENANCE: "border-t-status-maintenance",
};

/** Icono del estado de la máquina. Siempre va junto a la palabra: el color no informa solo. */
export function StatusIcon({ status, className }: { status: MachineStatus; className?: string }) {
  return (
    <span aria-hidden className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-md", BOX[status], className)}>
      {createElement(machineStatusIcon(status), { className: "h-5 w-5", strokeWidth: 2 })}
    </span>
  );
}
