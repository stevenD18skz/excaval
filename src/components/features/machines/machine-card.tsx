"use client";

import Link from "next/link";
import { BarChart3, Building2, Gauge, MapPin, type LucideIcon } from "lucide-react";
import { Plate } from "@/components/shared/plate";
import { StatusBadge, machineStatusIcon, machineStatusLabel, machineStatusTone } from "@/components/shared/status-badge";
import { TrafficLight } from "@/components/shared/traffic-light";
import type { Machine } from "@/lib/excaval/types";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { cn } from "@/lib/utils";
import { DocBadge, IncidentBadge, useMeterText } from "./machine-extras";
import { MachinePhotoUpload } from "./machine-photo-upload";
import { MachineStatusControl } from "./machine-status-control";
import { MACHINE_STATUS_TOP } from "./status-icon";
import { useChangeMachineStatus } from "./use-machine-status";

/**
 * Una máquina completa (D-052): foto, semáforo, horómetro, dónde y con quién está,
 * y los tres estados para cambiarla ahí mismo. Tocar el nombre abre la ficha.
 */
export function MachineCard({ machine: m, href, resultsHref, priority }: { machine: Machine; href: string; resultsHref: string; priority?: boolean }) {
  const actions = useExcavalActions();
  const changeStatus = useChangeMachineStatus();
  const meter = useMeterText(m);

  return (
    <li className={cn("@container relative flex flex-col rounded-lg border-t-[6px] bg-paper p-4 shadow-card transition-shadow duration-150 hover:ring-1 hover:ring-ink", MACHINE_STATUS_TOP[m.status])}>
      <div className="grid flex-1 grid-cols-[auto_minmax(0,1fr)] content-start gap-x-4 gap-y-3">
        <div className="flex h-26 gap-2 @md:row-span-2 @md:h-30">
          <MachinePhotoUpload
            src={m.photo}
            alt={m.name}
            compact
            priority={priority}
            onUpload={(key) => void actions.setMachinePhoto(m.code, key)}
            className="relative z-10 h-full w-26 @md:w-30"
          />
          <TrafficLight status={m.status} />
        </div>

        <div className="min-w-0">
          <h2 className="text-section leading-tight font-bold text-ink">
            <Link href={href} aria-label={`${m.name}, ${m.code}`} className="after:absolute after:inset-0 after:content-['']">
              {m.name}
            </Link>
          </h2>
          <p className="text-meta text-text-3">{m.type}</p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <Plate>{m.code}</Plate>
            <StatusBadge tone={machineStatusTone(m.status)} icon={machineStatusIcon(m.status)}>
              {machineStatusLabel(m.status)}
            </StatusBadge>
            <span className="text-meta text-text-3">{m.since}</span>
          </div>
        </div>

        <div className="col-span-2 flex min-w-0 flex-col gap-1.5 @md:col-span-1 @md:col-start-2">
          <Fact icon={Gauge}>{meter}</Fact>
          <Fact icon={MapPin}>{m.location}</Fact>
          <Fact icon={Building2}>{m.client}</Fact>
          <div className="mt-1 flex flex-wrap gap-1.5 empty:hidden">
            <IncidentBadge code={m.code} />
            <DocBadge code={m.code} />
          </div>
        </div>
      </div>

      <MachineStatusControl
        inline
        label={`Estado de ${m.code}`}
        status={m.status}
        onChange={(s) => changeStatus(m, s)}
        className="relative z-10 mt-3 border-t border-divider pt-3"
      />
      <div className="mt-1 -mb-2 flex items-center justify-between gap-3">
        <p className="min-w-0 text-meta text-text-3">{m.updated}</p>
        <Link
          href={resultsHref}
          aria-label={`Ver cuánto deja ${m.code}`}
          className="relative z-10 inline-flex min-h-12 shrink-0 items-center gap-1.5 text-meta font-semibold text-ink underline underline-offset-4"
        >
          <BarChart3 aria-hidden className="h-5 w-5" />
          Ver cuánto deja
        </Link>
      </div>
    </li>
  );
}

function Fact({ icon: Icon, children }: { icon: LucideIcon; children: string }) {
  return (
    <p className="flex items-start gap-2 text-meta text-text-2">
      <Icon aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-text-3" />
      <span className="min-w-0">{children}</span>
    </p>
  );
}
