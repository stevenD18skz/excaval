"use client";

import { useState } from "react";
import { AlertTriangle, Camera, ChevronDown, ChevronUp, Clock3, FileText, Loader2, Plus, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { StatusBadge, type StatusTone } from "@/components/shared/status-badge";
import { SectionLabel } from "@/components/shared/section-label";
import { showErrorToast } from "@/components/layout/action-toast";
import { usePanel } from "@/components/features/anotar/panel-context";
import { useExcavalData } from "@/lib/excaval/data-context";
import { canWrite } from "@/lib/excaval/data";
import { machineFileUrl } from "@/lib/excaval/actions";
import { capitalize, daysBetween, formatShortDate, monthKey, today } from "@/lib/excaval/dates";
import { hourStats, periodRange } from "@/lib/excaval/rendimiento";
import { INCIDENT_LABEL, type Machine, type MachineDocument } from "@/lib/excaval/types";

let seq = 0;
/** Abre la foto de un documento o novedad con un enlace temporal (Storage privado). */
export function MachineFileButton({ kind, id, label }: { kind: "documento" | "novedad"; id: string; label?: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <Button
      type="button"
      variant="outline"
      disabled={busy}
      onClick={async () => {
        const tab = window.open("", "_blank");
        setBusy(true);
        const res = await machineFileUrl(kind, id).catch(() => null);
        setBusy(false);
        if (res?.ok) {
          if (tab) tab.location.href = res.data.url;
          else window.location.assign(res.data.url);
        } else {
          tab?.close();
          showErrorToast(`archivo-${++seq}`, res && !res.ok ? res.error : "No se pudo abrir la foto.");
        }
      }}
    >
      {busy ? <Loader2 aria-hidden className="animate-spin" /> : <Camera aria-hidden />}
      {label ?? "Ver foto"}
    </Button>
  );
}

// ── Documentos ──────────────────────────────────────────────────────────

export function docStatus(d: Pick<MachineDocument, "expiresOn">, hoy: string): { tone: StatusTone; label: string; urgent: boolean } {
  const dias = daysBetween(hoy, d.expiresOn);
  if (dias < 0) return { tone: "maintenance", label: `Vencido hace ${-dias} día${dias === -1 ? "" : "s"}`, urgent: true };
  if (dias === 0) return { tone: "maintenance", label: "Vence hoy", urgent: true };
  if (dias <= 7) return { tone: "available", label: `Vence en ${dias} día${dias === 1 ? "" : "s"}`, urgent: true };
  if (dias <= 30) return { tone: "available", label: `Vence en ${dias} días`, urgent: false };
  return { tone: "working", label: "Al día", urgent: false };
}

/** Cuántos documentos de la máquina están vencidos o por vencer en 30 días. */
export function useDocAlerts(code: string) {
  const docs = useExcavalData((d) => d.documents.filter((x) => x.machineCode === code && !x.replaced));
  const hoy = today();
  const atencion = docs.filter((d) => daysBetween(hoy, d.expiresOn) <= 30);
  return {
    docs,
    atencion,
    urgentes: atencion.filter((d) => daysBetween(hoy, d.expiresOn) <= 7),
    vencidos: atencion.filter((d) => d.expiresOn < hoy),
  };
}

export function DocBadge({ code }: { code: string }) {
  const { atencion, vencidos } = useDocAlerts(code);
  if (atencion.length === 0) return null;
  const hoy = today();
  if (atencion.length === 1) {
    const d = atencion[0];
    const s = docStatus(d, hoy);
    const dias = daysBetween(hoy, d.expiresOn);
    // Texto corto y sin género ("SOAT venció", "Póliza vence en 5 días") para que quepa en la tarjeta.
    const texto = dias < 0 ? `${d.name} venció` : dias === 0 ? `${d.name} vence hoy` : `${d.name} vence en ${dias} día${dias === 1 ? "" : "s"}`;
    return (
      <StatusBadge tone={s.tone} icon={s.tone === "maintenance" ? AlertTriangle : Clock3} className="max-w-full whitespace-normal">
        {texto}
      </StatusBadge>
    );
  }
  return (
    <StatusBadge
      tone={vencidos.length ? "maintenance" : "available"}
      icon={vencidos.length ? AlertTriangle : Clock3}
      className="max-w-full whitespace-normal"
    >
      {atencion.length} documentos por atender
    </StatusBadge>
  );
}

/** "Horómetro 14.732 h, 132 h este mes": la última lectura y cuánto avanzó en el mes. */
export function useMeterText(m: Machine): string {
  const readings = useExcavalData((d) => d.readings);
  const { start, end } = periodRange(monthKey(today()), "mes");
  const { worked } = hourStats(m.code, readings, [], [], start, end);
  const nombre = m.meterUnit === "km" ? "Kilometraje" : "Horómetro";
  const avance = worked === null ? "sin lecturas este mes" : `${worked.toLocaleString("es-CO", { maximumFractionDigits: 1 })} ${m.meterUnit ?? "h"} este mes`;
  return `${nombre} ${m.hours}, ${avance}`;
}

export function DocumentsTab({ machine }: { machine: Machine }) {
  const all = useExcavalData((d) => d.documents.filter((x) => x.machineCode === machine.code));
  const role = useExcavalData((d) => d.me.role);
  const { open } = usePanel();
  const [verAnteriores, setVerAnteriores] = useState(false);
  const hoy = today();
  const activos = all.filter((d) => !d.replaced).sort((a, b) => a.expiresOn.localeCompare(b.expiresOn));
  const anteriores = all.filter((d) => d.replaced);
  const writer = canWrite(role);

  return (
    <div className="flex flex-col gap-3">
      {writer ? (
        <Button type="button" onClick={() => open({ kind: "documento", code: machine.code })}>
          <Plus aria-hidden /> Agregar documento
        </Button>
      ) : null}
      {activos.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border-control p-4">
          <p className="text-section font-semibold text-ink">Sin documentos guardados</p>
          <p className="text-body text-text-2">
            Agrega el SOAT, la técnico-mecánica o la póliza para recibir avisos antes de que venzan.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {activos.map((d) => {
            const s = docStatus(d, hoy);
            return (
              <li key={d.id} className="flex flex-col gap-3 rounded-lg bg-paper p-4 shadow-card">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-body font-semibold text-ink">
                    <FileText aria-hidden className="h-5 w-5" /> {d.name}
                  </span>
                  <StatusBadge tone={s.tone} icon={s.tone === "maintenance" ? AlertTriangle : s.tone === "available" ? Clock3 : undefined}>
                    {s.label}
                  </StatusBadge>
                </div>
                <p className="text-meta text-text-2">
                  {d.expiresOn < today() ? "Venció" : "Vence"} el {formatShortDate(d.expiresOn)} {d.expiresOn.slice(0, 4)}
                  {d.kind !== "OTRO" && d.label ? ` · ${d.label}` : ""}
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  {d.hasFile ? <MachineFileButton kind="documento" id={d.id} /> : <span className="text-meta text-text-2">Sin foto</span>}
                  {writer ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() =>
                        open({ kind: "documento", code: machine.code, docKind: d.kind, label: d.kind === "OTRO" ? (d.label ?? "") : undefined })
                      }
                    >
                      <RefreshCw aria-hidden /> Renovar
                    </Button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {writer && activos.length > 0 ? (
        // Objeción 3 de agy: el pago de la renovación se anota aparte, en un toque.
        <Button type="button" variant="outline" onClick={() => open({ kind: "gasto" })}>
          ¿Ya pagaste una renovación? Anotar el pago
        </Button>
      ) : null}
      {anteriores.length > 0 ? (
        <div>
          <Button type="button" variant="outline" className="w-full" aria-expanded={verAnteriores} onClick={() => setVerAnteriores((v) => !v)}>
            Documentos anteriores ({anteriores.length})
            {verAnteriores ? <ChevronUp aria-hidden /> : <ChevronDown aria-hidden />}
          </Button>
          {verAnteriores ? (
            <ul className="mt-1 flex flex-col gap-1">
              {anteriores.map((d) => (
                <li key={d.id} className="text-meta text-text-2">
                  {d.name} · vencía el {formatShortDate(d.expiresOn)} {d.expiresOn.slice(0, 4)}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

// ── Novedades de la máquina ─────────────────────────────────────────────

/** "Novedad sin atender" en la lista: la reportó el operario y nadie la ha resuelto. */
export function IncidentBadge({ code }: { code: string }) {
  const open = useExcavalData((d) => d.incidents.filter((i) => i.machineCode === code && !i.resolved));
  if (open.length === 0) return null;
  const grave = open.some((i) => i.stopped || i.kind === "ACCIDENTE");
  return (
    <StatusBadge tone={grave ? "maintenance" : "available"} icon={AlertTriangle} className="max-w-full whitespace-normal">
      {grave ? "Reportada parada" : open.length === 1 ? "1 novedad" : `${open.length} novedades`}
    </StatusBadge>
  );
}

export function MachineIncidents({ machine }: { machine: Machine }) {
  const incidents = useExcavalData((d) => d.incidents.filter((i) => i.machineCode === machine.code && !i.resolved));
  const role = useExcavalData((d) => d.me.role);
  const { open } = usePanel();
  if (incidents.length === 0) return null;
  return (
    <section className="flex flex-col gap-2">
      <SectionLabel as="h3">Novedades sin atender</SectionLabel>
      {incidents.map((i) => {
        const grave = i.stopped || i.kind === "ACCIDENTE";
        return (
          <div key={i.id} className={cn("rounded-lg p-4 text-ink", grave ? "bg-status-maintenance-bg" : "bg-status-available-bg")}>
            <p className="text-body font-semibold">
              {INCIDENT_LABEL[i.kind]}, {i.stopped ? "máquina parada" : "sigue trabajando"}
            </p>
            <p className="mt-1 text-body">{i.description.trim() ? <>&quot;{i.description.trim()}&quot;</> : "Sin comentario (ver foto)"}</p>
            <p className="text-meta">
              Reportó {i.by} · {capitalize(formatShortDate(i.at.slice(0, 10)))}
            </p>
            <div className="mt-3 flex flex-wrap gap-2 empty:hidden">
              {canWrite(role) ? (
                <>
                  <Button type="button" onClick={() => open({ kind: "atender", incidentId: i.id })}>
                    Marcar atendida
                  </Button>
                  {machine.status === "MAINTENANCE" ? null : (
                    <Button type="button" variant="outline" onClick={() => open({ kind: "taller", code: machine.code })}>
                      Enviar a taller
                    </Button>
                  )}
                </>
              ) : null}
              {i.hasPhoto ? <MachineFileButton kind="novedad" id={i.id} /> : null}
            </div>
          </div>
        );
      })}
    </section>
  );
}
