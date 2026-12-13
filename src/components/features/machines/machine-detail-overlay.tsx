"use client";

import { useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { usePanel } from "@/components/features/anotar/panel-context";
import { useExcavalData } from "@/lib/excaval/data-context";
import { canWrite } from "@/lib/excaval/data";
import { DocumentsTab, MachineIncidents, PerHourBlock, useDocAlerts } from "./machine-extras";
import { Clock, Gauge, Home, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useIsDesktop } from "@/lib/use-is-desktop";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import type { Expense, Invoice, Machine, MachineStatus, MaintenanceRecord } from "@/lib/excaval/types";
import { machineFinancialsFor, machineMovements } from "@/lib/excaval/aggregates";
import { formatMoney } from "@/lib/excaval/money";
import { formatShortDate } from "@/lib/excaval/dates";
import { Plate } from "@/components/shared/plate";
import { CategoryIcon } from "@/components/shared/category-icon";
import { Money } from "@/components/shared/money";
import { Segmented } from "@/components/shared/segmented";
import { StatCard } from "@/components/shared/stat-card";
import { SectionLabel } from "@/components/shared/section-label";
import { TrafficLight } from "@/components/shared/traffic-light";
import { StatusBadge } from "@/components/shared/status-badge";
import { MachineStatusControl } from "./machine-status-control";
import { MachinePhotoUpload } from "./machine-photo-upload";

function InfoCard({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-2.5 border border-divider p-3">
      <span aria-hidden className="mt-0.5 shrink-0 text-ink">{icon}</span>
      <div className="min-w-0">
        <div className="text-label font-semibold text-text-2">{label}</div>
        <div className="mt-0.5 text-body text-ink">{value}</div>
      </div>
    </div>
  );
}

function SemaforoTab({
  machine,
  onChangeStatus,
  onUploadPhoto,
}: {
  machine: Machine;
  onChangeStatus: (code: string, status: MachineStatus) => void;
  onUploadPhoto: (code: string, photo: string) => void;
}) {
  const metricLabel = machine.hours.includes("km") ? "kilometraje" : "horómetro";

  return (
    <div className="flex flex-col gap-4">
      <MachinePhotoUpload
        src={machine.photo}
        alt={machine.name}
        onUpload={(dataUrl) => onUploadPhoto(machine.code, dataUrl)}
        priority
        className="h-44 w-full"
      />

      <div>
        <h2 className="font-heading text-figure font-bold text-ink">{machine.name}</h2>
        <p className="mt-1 text-meta text-text-2">
          {machine.type} · {metricLabel} {machine.hours}
        </p>
      </div>

      <div className="flex items-start gap-4">
        <TrafficLight status={machine.status} dotSize={24} variant="dark" className="shrink-0" />
        <MachineStatusControl
          status={machine.status}
          onChange={(status) => onChangeStatus(machine.code, status)}
          variant="sheet"
          className="flex-1"
        />
      </div>

      <div className="flex flex-col gap-2.5">
        <InfoCard
          icon={<MapPin className="h-5 w-5" strokeWidth={1.8} />}
          label="Ubicación actual"
          value={machine.location}
        />
        <InfoCard
          icon={<Home className="h-5 w-5" strokeWidth={1.8} />}
          label="Cliente / proyecto"
          value={machine.client}
        />
        <InfoCard
          icon={<Clock className="h-5 w-5" strokeWidth={1.8} />}
          label="Último cambio"
          value={machine.updated}
        />
      </div>
    </div>
  );
}

function RendimientoTab({
  machine,
  invoices,
  expenses,
  maintenanceRecords,
}: {
  machine: Machine;
  invoices: Invoice[];
  expenses: Expense[];
  maintenanceRecords: MaintenanceRecord[];
}) {
  const fin = machineFinancialsFor(machine.code, invoices, expenses);
  const movements = machineMovements(machine.code, invoices, expenses);
  const records = maintenanceRecords.filter((r) => r.machineCode === machine.code);

  return (
    <div className="flex flex-col gap-4">
      <PerHourBlock machine={machine} />
      <SectionLabel>Desde el inicio</SectionLabel>
      <div className="border border-divider bg-surface p-4 text-ink">
        <span className="text-label font-semibold text-ink">
          {fin.neta >= 0 ? "Facturó más de lo que gastó" : "Gastó más de lo que facturó"}
        </span>
        <div className="tabular mt-1 font-heading text-title font-bold">
          {fin.neta > 0 ? "+" : ""}
          <Money value={fin.neta} className="text-ink" />
        </div>
        <div className="mt-1 text-meta text-text-2">
          {fin.neta >= 0
            ? `De cada $ 100 que facturó, le quedaron $ ${fin.margen}`
            : "Los gastos de esta máquina superan lo que facturó"}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <StatCard
          label="Facturó"
          labelClassName="text-status-working-text"
          value={<Money value={fin.ingresos} variant="short" />}
        />
        <StatCard
          label="Gastó"
          labelClassName="text-status-maintenance-text"
          value={<Money value={fin.egresos} variant="short" />}
        />
      </div>

      <div>
        <SectionLabel>Ficha técnica</SectionLabel>
        <dl className="mt-2 flex flex-col">
          {machine.specs.map((s) => (
            <div
              key={s.label}
              className="flex items-center justify-between gap-3 border-b border-divider py-2 text-meta last:border-b-0"
            >
              <dt className="text-text-2">{s.label}</dt>
              <dd className="text-right font-semibold text-ink">{s.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      {records.length > 0 ? (
        <div>
          <SectionLabel>Historial de mantenimiento</SectionLabel>
          <div className="mt-2 flex flex-col gap-2">
            {records.map((r) => (
              <div key={r.id} className="border border-divider p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-body font-semibold text-ink">
                    {r.reason}
                  </span>
                  <StatusBadge tone={r.status === "EN_CURSO" ? "maintenance" : "off"}>
                    {r.status === "EN_CURSO" ? "En curso" : "Finalizado"}
                  </StatusBadge>
                </div>
                <div className="mt-1 text-meta text-text-3">
                  Desde el {formatShortDate(r.startDate)} · {r.estimatedDays} días estimados
                  {r.cost > 0 ? ` · ${formatMoney(r.cost)}` : ""}
                  {r.hasInvoice ? " · con factura" : ""}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div>
        <SectionLabel>Movimientos de la máquina</SectionLabel>
        {movements.length === 0 ? (
          <p className="mt-2 text-meta text-text-3">
            Sin facturas ni salidas registradas todavía.
          </p>
        ) : (
          <div className="mt-2 flex flex-col gap-2">
            {movements.map((m) => (
              <div key={m.id} className="flex items-center gap-3 border border-divider p-3">
                <CategoryIcon kind={m.icon} />
                <span className="min-w-0 flex-1">
                  <span className="block text-body font-semibold text-ink">{m.title}</span>
                  <span className="block text-meta text-text-3">{m.sub}</span>
                </span>
                <span
                  className={cn(
                    "tabular shrink-0 text-body font-semibold",
                    m.kind === "income" ? "text-status-working-text" : "text-ink"
                  )}
                >
                  <Money value={m.amount} sign={m.kind === "expense" ? "negative" : "none"} />
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function DetailBody({
  machine,
  invoices,
  expenses,
  maintenanceRecords,
  onChangeStatus,
  onUploadPhoto,
}: {
  machine: Machine;
  invoices: Invoice[];
  expenses: Expense[];
  maintenanceRecords: MaintenanceRecord[];
  onChangeStatus: (code: string, status: MachineStatus) => void;
  onUploadPhoto: (code: string, photo: string) => void;
}) {
  // Desde una alerta de plata del Inicio se llega directo a Rendimiento.
  const mtab = useSearchParams().get("mtab");
  const initialTab = mtab === "rendimiento" || mtab === "documentos" ? mtab : "semaforo";
  const [tab, setTab] = useState<"semaforo" | "rendimiento" | "documentos">(initialTab);
  const { urgentes } = useDocAlerts(machine.code);
  const role = useExcavalData((d) => d.me.role);
  const { open } = usePanel();

  return (
    <div className="flex flex-col gap-4 overflow-y-auto p-4">
      <Segmented
        label="Sección del detalle"
        value={tab}
        onChange={(v) => setTab(v as "semaforo" | "rendimiento" | "documentos")}
        options={[
          { value: "semaforo", label: "Estado" },
          { value: "rendimiento", label: "Rendimiento" },
          { value: "documentos", label: urgentes.length ? `Documentos (${urgentes.length})` : "Documentos" },
        ]}
      />

      {tab === "semaforo" ? (
        <>
          <SemaforoTab
            machine={machine}
            onChangeStatus={onChangeStatus}
            onUploadPhoto={onUploadPhoto}
          />
          {canWrite(role) ? (
            <Button type="button" variant="outline" onClick={() => open({ kind: "horometro", code: machine.code })}>
              <Gauge aria-hidden /> Anotar {machine.meterUnit === "km" ? "kilometraje" : "horómetro"}
            </Button>
          ) : null}
          <MachineIncidents machine={machine} />
        </>
      ) : tab === "documentos" ? (
        <DocumentsTab machine={machine} />
      ) : (
        <RendimientoTab
          machine={machine}
          invoices={invoices}
          expenses={expenses}
          maintenanceRecords={maintenanceRecords}
        />
      )}
    </div>
  );
}

interface MachineDetailOverlayProps {
  machine: Machine | null;
  invoices: Invoice[];
  expenses: Expense[];
  maintenanceRecords: MaintenanceRecord[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChangeStatus: (code: string, status: MachineStatus) => void;
  onUploadPhoto: (code: string, photo: string) => void;
}

/** Detalle de máquina: Sheet (bottom) en móvil, Dialog centrado en escritorio — Semáforo / Rendimiento. */
export function MachineDetailOverlay({
  machine,
  invoices,
  expenses,
  maintenanceRecords,
  open,
  onOpenChange,
  onChangeStatus,
  onUploadPhoto,
}: MachineDetailOverlayProps) {
  const isDesktop = useIsDesktop();
  if (!machine) return null;

  return (
    <>
      <Sheet open={open && isDesktop === false} onOpenChange={onOpenChange}>
        <SheetContent
            overlayClassName="lg:hidden"
          side="bottom"
          className="max-h-[92%] gap-0 rounded-none border-t-[3px] border-accent-500 bg-paper p-0 shadow-none lg:hidden"
        >
          <div className="flex min-h-16 items-center gap-2.5 border-b border-divider py-3 pr-16 pl-4">
            <Plate variant="dark">{machine.code}</Plate>
            <span className="text-meta font-semibold text-text-2">{machine.name}</span>
          </div>
          <DetailBody
            key={machine.code}
            machine={machine}
            invoices={invoices}
            expenses={expenses}
            maintenanceRecords={maintenanceRecords}
            onChangeStatus={onChangeStatus}
            onUploadPhoto={onUploadPhoto}
          />
        </SheetContent>
      </Sheet>

      <Dialog open={open && isDesktop === true} onOpenChange={onOpenChange}>
        <DialogContent overlayClassName="hidden lg:block" className="hidden max-h-[88%] max-w-[480px] gap-0 overflow-y-auto rounded-none border border-ink border-t-[3px] border-t-accent-500 bg-paper p-0 shadow-[0_24px_60px_rgba(20,20,20,.35)] ring-0 sm:max-w-[480px] lg:grid">
          <div className="flex min-h-16 items-center gap-2.5 border-b border-divider py-3 pr-16 pl-4">
            <Plate variant="dark">{machine.code}</Plate>
            <span className="text-meta font-semibold text-text-2">{machine.name}</span>
          </div>
          <DetailBody
            key={machine.code}
            machine={machine}
            invoices={invoices}
            expenses={expenses}
            maintenanceRecords={maintenanceRecords}
            onChangeStatus={onChangeStatus}
            onUploadPhoto={onUploadPhoto}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
