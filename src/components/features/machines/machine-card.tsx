import Link from "next/link";
import { ChevronDown, ChevronRight, MapPin } from "lucide-react";
import type { Machine } from "@/lib/excaval/types";
import { Plate } from "@/components/shared/plate";
import { TrafficLight } from "@/components/shared/traffic-light";
import { MachinePhoto } from "./machine-photo";
import { DocBadge, MeterLine } from "./machine-extras";
import {
  StatusBadge,
  machineStatusIcon,
  machineStatusLabel,
  machineStatusTone,
} from "@/components/shared/status-badge";

interface MachineCardProps {
  machine: Machine;
  href: string;
  priority?: boolean;
  /** Abre "Cambiar estado" (botón aparte del enlace a la ficha). */
  onChangeStatus?: () => void;
}

/** Tarjeta de máquina móvil: nombre como título, placa y estado con icono y palabra. */
export function MachineCard({ machine, href, priority = false, onChangeStatus }: MachineCardProps) {
  return (
    <div className="flex flex-col border border-divider">
    <Link href={href} className="flex gap-3 p-3 active:bg-surface">
      <div className="flex shrink-0 flex-col items-center gap-2">
        <MachinePhoto src={machine.photo} alt={machine.name} priority={priority} className="h-16 w-16" />
        <TrafficLight status={machine.status} dotSize={12} variant="light" />
      </div>

      <div className="min-w-0 flex-1">
        <div className="text-section font-semibold text-ink">{machine.name}</div>
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          <Plate variant="dark">{machine.code}</Plate>
          <StatusBadge tone={machineStatusTone(machine.status)} icon={machineStatusIcon(machine.status)}>
            {machineStatusLabel(machine.status)}
          </StatusBadge>
          <DocBadge code={machine.code} />
        </div>
        <div className="mt-1.5 flex items-center gap-1.5 text-meta text-text-2">
          <MapPin aria-hidden className="h-4 w-4 shrink-0" strokeWidth={1.8} />
          <span>{machine.location}</span>
        </div>
        <div className="text-meta text-text-3">
          {machine.client} · {machine.since}
        </div>
        <MeterLine machine={machine} />
      </div>
      <ChevronRight aria-hidden className="h-5 w-5 shrink-0 self-center text-text-3" strokeWidth={1.8} />
    </Link>
    {onChangeStatus ? (
      <button
        type="button"
        onClick={onChangeStatus}
        className="flex min-h-12 items-center justify-between gap-2 border-t border-divider px-3 text-left text-body font-semibold text-ink hover:bg-surface"
      >
        <span>Cambiar estado</span>
        <ChevronDown aria-hidden className="h-5 w-5" strokeWidth={1.8} />
      </button>
    ) : null}
    </div>
  );
}
