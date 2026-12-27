"use client";

import Link from "@/components/shared/enlace";
import { AlertTriangle, BarChart3, Building2, ChevronRight, MapPin, type LucideIcon } from "lucide-react";
import { Plate } from "@/components/shared/plate";
import { StatusBadge, machineStatusIcon, machineStatusLabel, machineStatusTone } from "@/components/shared/status-badge";
import { TrafficLight } from "@/components/shared/traffic-light";
import type { Machine } from "@/lib/excaval/types";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { cn } from "@/lib/utils";
import { IncidentBadge, papelVencido, useDocAlerts } from "./machine-extras";
import { MachinePhotoUpload } from "./machine-photo-upload";
import { MachineStatusControl } from "./machine-status-control";
import { MeterGauge } from "./meter-gauge";
import { PapersStrip } from "./papers";
import { MACHINE_STATUS_TOP } from "./status-icon";
import { useChangeMachineStatus } from "./use-machine-status";

/**
 * Una máquina completa (D-052, D-053): la foto con su placa y su semáforo,
 * dónde y con quién está, el horómetro, los papeles y los tres estados para
 * cambiarla ahí mismo. Tocar el nombre abre la ficha.
 */
export function MachineCard({
  machine: m,
  href,
  resultsHref,
  papersHref,
  priority,
}: {
  machine: Machine;
  href: string;
  resultsHref: string;
  papersHref: string;
  priority?: boolean;
}) {
  const actions = useExcavalActions();
  const changeStatus = useChangeMachineStatus();
  const { vencidos } = useDocAlerts(m.code);
  const quien = m.client && m.client !== "Sin asignar" ? m.client : null;

  return (
    <li className={cn("@container relative flex flex-col overflow-hidden rounded-lg border-t-[6px] bg-paper shadow-card transition-shadow duration-150 hover:ring-1 hover:ring-ink", MACHINE_STATUS_TOP[m.status])}>
      <div className="relative flex h-44 bg-ink @md:h-52">
        <MachinePhotoUpload
          machine={m}
          compact
          priority={priority}
          onUpload={(key) => void actions.setMachinePhoto(m.code, key)}
          className="min-w-0 flex-1"
        />
        <TrafficLight status={m.status} size="lg" className="rounded-none px-3" />
        <Plate size="lg" className="absolute bottom-2 left-2">
          {m.code}
        </Plate>
      </div>
      {/* Trabajar con un papel vencido es multa: se ve antes que cualquier otro dato. */}
      {vencidos.length > 0 ? (
        <Link
          href={papersHref}
          className="relative z-10 flex min-h-12 items-center gap-2 bg-status-maintenance px-4 py-2 text-meta font-semibold text-paper transition-colors duration-150 hover:bg-status-maintenance-text"
        >
          <AlertTriangle aria-hidden className="h-5 w-5 shrink-0" />
          <span className="min-w-0 flex-1">
            {m.status === "WORKING" ? "Trabaja con " : "Tiene "}
            {vencidos.length === 1 ? papelVencido(vencidos[0]) : `${vencidos.length} papeles vencidos`}
          </span>
          <ChevronRight aria-hidden className="h-5 w-5 shrink-0" />
        </Link>
      ) : null}

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div>
          <div className="flex items-start justify-between gap-3">
            <h2 className="min-w-0 text-section leading-tight font-bold text-ink">
              <Link href={href} aria-label={`${m.name}, ${m.code}`} className="after:absolute after:inset-0 after:content-['']">
                {m.name}
              </Link>
            </h2>
            {actions.canWrite ? null : (
              <StatusBadge tone={machineStatusTone(m.status)} icon={machineStatusIcon(m.status)}>
                {machineStatusLabel(m.status)}
              </StatusBadge>
            )}
          </div>
          <p className="text-meta text-text-3">
            {m.type}, {m.since}
          </p>
        </div>
        <div className="flex flex-col gap-1.5">
          {quien ? <Fact icon={Building2}>{quien}</Fact> : null}
          <Fact icon={MapPin}>{m.location}</Fact>
          <div className="mt-0.5 empty:hidden">
            <IncidentBadge code={m.code} />
          </div>
        </div>
        <MeterGauge machine={m} />
        <PapersStrip machine={m} href={papersHref} className="relative z-10" />

        <div className="mt-auto">
          <MachineStatusControl inline label={`Estado de ${m.code}`} status={m.status} onChange={(s) => changeStatus(m, s)} className="relative z-10" />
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
        </div>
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
