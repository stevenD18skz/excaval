"use client";

import { useState } from "react";
import { AlertTriangle, Camera, ChevronDown, ChevronUp, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import { SectionLabel } from "@/components/shared/section-label";
import { showErrorToast } from "@/components/layout/action-toast";
import { usePanel } from "@/components/features/anotar/panel-context";
import { useExcavalData } from "@/lib/excaval/data-context";
import { canWrite } from "@/lib/excaval/data";
import { machineFileUrl } from "@/lib/excaval/actions";
import { capitalize, daysBetween, formatShortDate, today } from "@/lib/excaval/dates";
import { INCIDENT_LABEL, type Machine, type MachineDocument } from "@/lib/excaval/types";
import { FilePreview } from "@/components/features/anotar/support-preview";
import { ExcavalIcon } from "@/components/icons/excaval-icon";
import { PapersGrid } from "./papers";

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

/** "la técnico-mecánica vencida", "el SOAT vencido": para decirlo dentro de una frase. */
export function papelVencido(d: MachineDocument): string {
  if (d.kind === "TECNOMECANICA") return "la técnico-mecánica vencida";
  if (d.kind === "POLIZA") return "la póliza vencida";
  return d.kind === "SOAT" ? "el SOAT vencido" : `${d.name} vencido`;
}

export function DocumentsTab({ machine }: { machine: Machine }) {
  const all = useExcavalData((d) => d.documents.filter((x) => x.machineCode === machine.code));
  const role = useExcavalData((d) => d.me.role);
  const { open } = usePanel();
  const [verAnteriores, setVerAnteriores] = useState(false);
  const anteriores = all.filter((d) => d.replaced);
  const writer = canWrite(role);

  return (
    <div className="flex flex-col gap-4">
      <PapersGrid machine={machine} writer={writer} />
      {writer ? (
        // Objeción 3 de agy: el pago de la renovación se anota aparte, en un toque.
        <Button type="button" variant="outline" onClick={() => open({ kind: "gasto" })}>
          <ExcavalIcon name="pagos" /> ¿Ya pagaste una renovación? Anotar el pago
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
              {INCIDENT_LABEL[i.kind]}, {i.stopped ? "máquina parada" : "puede trabajar así"}
            </p>
            <p className="mt-1 text-body">{i.description.trim() ? <>&quot;{i.description.trim()}&quot;</> : "Sin comentario (ver foto)"}</p>
            <p className="text-meta">
              Reportó {i.by} · {capitalize(formatShortDate(i.at.slice(0, 10)))}
            </p>
            <div className="mt-3 flex flex-wrap gap-2 empty:hidden">
              {canWrite(role) ? (
                <>
                  <Button type="button" variant="outline" onClick={() => open({ kind: "atender", incidentId: i.id })}>
                    Marcar atendida
                  </Button>
                  {machine.status === "MAINTENANCE" ? null : (
                    <Button type="button" variant="outline" onClick={() => open({ kind: "taller", code: machine.code })}>
                      Enviar a taller
                    </Button>
                  )}
                </>
              ) : null}
            </div>
            {i.hasPhoto ? <FilePreview href={`/api/archivo/novedad/${i.id}`} pdf={false} label="Ver foto" className="mt-3" /> : null}
          </div>
        );
      })}
    </section>
  );
}
