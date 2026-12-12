import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Clock, Wrench, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { InvoiceView, MachineStatus } from "@/lib/excaval/types";

type InvoiceState = Pick<InvoiceView, "status" | "overdue">;

export type StatusTone = "working" | "available" | "maintenance" | "off";

/** Estado = color + icono + palabra (DISENO §4): nunca solo color. */
const TONE_ICON: Record<StatusTone, LucideIcon | null> = {
  working: CheckCircle2,
  available: Clock,
  maintenance: AlertTriangle,
  off: null,
};

const TONE_CLASSES: Record<StatusTone, string> = {
  working: "bg-status-working-bg text-status-working-text border-status-working",
  available:
    "bg-status-available-bg text-status-available-text border-status-available-border",
  maintenance:
    "bg-status-maintenance-bg text-status-maintenance-text border-status-maintenance",
  off: "bg-surface text-text-3 border-divider",
};

interface StatusBadgeProps {
  tone: StatusTone;
  children: ReactNode;
  /** Icono propio (ej. llave para "En taller"). Por defecto, el del tono. */
  icon?: LucideIcon | null;
  className?: string;
}

export function StatusBadge({ tone, children, icon, className }: StatusBadgeProps) {
  const Icon = icon === undefined ? TONE_ICON[tone] : icon;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 border px-2 py-0.5 text-label font-semibold whitespace-nowrap",
        TONE_CLASSES[tone],
        className
      )}
    >
      {Icon ? <Icon aria-hidden className="h-4 w-4 shrink-0" strokeWidth={2} /> : null}
      {children}
    </span>
  );
}

const MACHINE_STATUS_LABEL: Record<MachineStatus, string> = {
  WORKING: "Trabajando",
  AVAILABLE: "Disponible",
  MAINTENANCE: "En taller",
};

const MACHINE_STATUS_ICON: Record<MachineStatus, LucideIcon> = {
  WORKING: CheckCircle2,
  AVAILABLE: Clock,
  MAINTENANCE: Wrench,
};

export function machineStatusIcon(status: MachineStatus): LucideIcon {
  return MACHINE_STATUS_ICON[status];
}

const MACHINE_STATUS_TONE: Record<MachineStatus, StatusTone> = {
  WORKING: "working",
  AVAILABLE: "available",
  MAINTENANCE: "maintenance",
};

export function machineStatusLabel(status: MachineStatus): string {
  return MACHINE_STATUS_LABEL[status];
}

export function machineStatusTone(status: MachineStatus): StatusTone {
  return MACHINE_STATUS_TONE[status];
}

export function invoiceStatusLabel(invoice: InvoiceState): string {
  if (invoice.status === "PAID") return "Pagada";
  if (invoice.overdue) return invoice.status === "PARTIAL" ? "Vencida · abono" : "Vencida";
  return invoice.status === "PARTIAL" ? "Abono parcial" : "Por cobrar";
}

export function invoiceStatusTone(invoice: InvoiceState): StatusTone {
  if (invoice.status === "PAID") return "working";
  return invoice.overdue ? "maintenance" : "available";
}


