import Link from "next/link";
import { BarChart3, Home, MapPin } from "lucide-react";
import type { Machine, MachineStatus } from "@/lib/excaval/types";
import { Plate } from "@/components/shared/plate";
import { TrafficLight } from "@/components/shared/traffic-light";
import { DocBadge, MeterLine } from "./machine-extras";
import { MachineStatusControl } from "./machine-status-control";
import { MachinePhotoUpload } from "./machine-photo-upload";
import {
  StatusBadge,
  machineStatusIcon,
  machineStatusLabel,
  machineStatusTone,
} from "@/components/shared/status-badge";

const BORDER_VAR: Record<MachineStatus, string> = {
  WORKING: "var(--status-working)",
  AVAILABLE: "var(--status-available)",
  MAINTENANCE: "var(--status-maintenance)",
};

interface MachineCardDesktopProps {
  machine: Machine;
  /** Abre el detalle (Semáforo / Rendimiento) en un Dialog. */
  href: string;
  onChangeStatus: (code: string, status: MachineStatus) => void;
  onUploadPhoto: (code: string, photo: string) => void;
  priority?: boolean;
}

/** Tarjeta de máquina de escritorio — el estado se cambia inline, sin abrir nada. */
export function MachineCardDesktop({
  machine,
  href,
  onChangeStatus,
  onUploadPhoto,
  priority = false,
}: MachineCardDesktopProps) {
  return (
    <div
      className="flex gap-4 border border-divider border-t-4 p-4"
      style={{ borderTopColor: BORDER_VAR[machine.status] }}
    >
      <MachinePhotoUpload
        src={machine.photo}
        alt={machine.name}
        onUpload={(dataUrl) => onUploadPhoto(machine.code, dataUrl)}
        compact
        priority={priority}
        className="h-24 w-24"
      />

      <TrafficLight status={machine.status} dotSize={16} variant="dark" className="shrink-0 self-start" />

      <div className="min-w-0 flex-1">
        <div className="text-section font-semibold text-ink">{machine.name}</div>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <Plate variant="dark">{machine.code}</Plate>
          <StatusBadge tone={machineStatusTone(machine.status)} icon={machineStatusIcon(machine.status)}>
            {machineStatusLabel(machine.status)}
          </StatusBadge>
          <span className="text-meta text-text-3">{machine.since}</span>
          <DocBadge code={machine.code} />
        </div>
        <MeterLine machine={machine} />
        <div className="text-meta text-text-3">{machine.type}</div>

        <div className="mt-1.5 flex items-center gap-1.5 text-meta text-text-2">
          <MapPin aria-hidden className="h-4 w-4 shrink-0" strokeWidth={1.8} />
          <span className="truncate">{machine.location}</span>
        </div>
        <div className="mt-0.5 flex items-center gap-1.5 text-meta text-text-2">
          <Home aria-hidden className="h-4 w-4 shrink-0" strokeWidth={1.8} />
          <span className="truncate">{machine.client}</span>
        </div>

        <MachineStatusControl
          status={machine.status}
          onChange={(status) => onChangeStatus(machine.code, status)}
          variant="inline"
          className="mt-3"
        />

        <div className="mt-2 flex items-center justify-between gap-2">
          <p className="text-meta text-text-3">{machine.updated}</p>
          <Link
            href={href}
            className="inline-flex min-h-12 shrink-0 items-center gap-1.5 text-meta font-semibold text-ink underline underline-offset-4"
          >
            <BarChart3 aria-hidden className="h-4 w-4" strokeWidth={1.8} />
            Ver rendimiento
          </Link>
        </div>
      </div>
    </div>
  );
}
