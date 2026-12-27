"use client";

import Link from "@/components/shared/enlace";
import { ChevronRight } from "lucide-react";
import { MachinePhoto } from "./machine-photo";
import { Plate } from "@/components/shared/plate";
import { machineStatusIcon, machineStatusLabel, machineStatusTone, StatusBadge } from "@/components/shared/status-badge";
import { useExcavalData } from "@/lib/excaval/data-context";

/** La máquina de una factura o un pago: se reconoce por la foto y la placa, y lleva a su ficha. */
export function MachineTile({ code }: { code: string }) {
  const m = useExcavalData((d) => d.machines.find((x) => x.code === code));
  if (!m) return null;
  return (
    <Link
      href={`/maquinas?maquina=${m.code}`}
      className="flex items-center gap-3 overflow-hidden rounded-lg bg-paper pr-3 shadow-card transition-shadow duration-150 hover:ring-1 hover:ring-ink active:bg-surface"
    >
      <MachinePhoto machine={m} alt="" className="h-24 w-32 rounded-none" />
      <span className="min-w-0 flex-1 py-2">
        <span className="block text-body leading-snug font-semibold text-ink">{m.name}</span>
        <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <Plate>{m.code}</Plate>
          <StatusBadge tone={machineStatusTone(m.status)} icon={machineStatusIcon(m.status)}>
            {machineStatusLabel(m.status)}
          </StatusBadge>
        </span>
      </span>
      <ChevronRight aria-hidden className="h-5 w-5 shrink-0 text-text-3" />
    </Link>
  );
}
