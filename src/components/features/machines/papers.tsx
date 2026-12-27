"use client";

import Link from "@/components/shared/enlace";
import { AlertTriangle, CheckCircle2, Clock3, Plus, RefreshCw, Upload, type LucideIcon } from "lucide-react";
import { FilePreview } from "@/components/features/anotar/support-preview";
import { usePanel } from "@/components/features/anotar/panel-context";
import { ExcavalIcon, machineShape, type IconName } from "@/components/icons/excaval-icon";
import { StatusBadge, type StatusTone } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { daysBetween, formatLongDate, today, type ISODate } from "@/lib/excaval/dates";
import { useExcavalData } from "@/lib/excaval/data-context";
import { DOCUMENT_KIND_LABEL, type DocumentKind, type Machine, type MachineDocument } from "@/lib/excaval/types";
import { cn } from "@/lib/utils";

/** Los papeles de una máquina (SOAT, técnico-mecánica, póliza): qué tan vigentes están, de un vistazo (D-053). */

const ICON: Record<DocumentKind, IconName> = { SOAT: "soat", TECNOMECANICA: "tecnomecanica", POLIZA: "poliza", OTRO: "documento" };
const STATE_ICON: Record<StatusTone, LucideIcon> = { working: CheckCircle2, available: Clock3, maintenance: AlertTriangle, off: Upload };
const BAR: Record<StatusTone, string> = {
  working: "bg-status-working",
  available: "bg-accent-500 ring-[1.5px] ring-ink ring-inset",
  maintenance: "bg-status-maintenance",
  off: "bg-transparent",
};
const TEXT: Record<StatusTone, string> = {
  working: "text-status-working-text",
  available: "text-accent-ink",
  maintenance: "text-status-maintenance-text",
  off: "text-text-2",
};

export function docStatus(d: Pick<MachineDocument, "expiresOn">, hoy: ISODate): { tone: StatusTone; label: string; urgent: boolean } {
  const dias = daysBetween(hoy, d.expiresOn);
  if (dias < 0) return { tone: "maintenance", label: `Venció hace ${-dias} día${dias === -1 ? "" : "s"}`, urgent: true };
  if (dias === 0) return { tone: "maintenance", label: "Vence hoy", urgent: true };
  if (dias <= 30) return { tone: "available", label: `Vence en ${dias} día${dias === 1 ? "" : "s"}`, urgent: dias <= 7 };
  return { tone: "working", label: "Al día", urgent: false };
}

/** Cuánto le queda, sobre un año (lo que duran casi todos). Vencido: la barra llena en rojo. */
function ValidityBar({ expiresOn, hoy, className }: { expiresOn: ISODate; hoy: ISODate; className?: string }) {
  const { tone } = docStatus({ expiresOn }, hoy);
  const pct = tone === "maintenance" ? 100 : Math.max(6, Math.min(100, (daysBetween(hoy, expiresOn) / 365) * 100));
  return (
    <span aria-hidden className={cn("block h-2 bg-surface-strong", className)}>
      <span className={cn("block h-full", BAR[tone])} style={{ width: `${pct}%` }} />
    </span>
  );
}

interface Paper {
  kind: DocumentKind;
  name: string;
  doc?: MachineDocument;
}

/** Los que tiene y los que debería tener. La técnico-mecánica solo se espera en las volquetas. */
function papersOf(machine: Machine, docs: MachineDocument[]): Paper[] {
  const activos = docs.filter((d) => d.machineCode === machine.code && !d.replaced);
  const esperados: DocumentKind[] = machineShape(machine) === "volqueta" ? ["SOAT", "TECNOMECANICA", "POLIZA"] : ["SOAT", "POLIZA"];
  return [
    ...(["SOAT", "TECNOMECANICA", "POLIZA"] as const).flatMap((kind): Paper[] => {
      const doc = activos.find((d) => d.kind === kind);
      return doc || esperados.includes(kind) ? [{ kind, name: DOCUMENT_KIND_LABEL[kind], doc }] : [];
    }),
    ...activos.filter((d) => d.kind === "OTRO").map((doc): Paper => ({ kind: "OTRO", name: doc.name, doc })),
  ];
}

/** Primero lo vencido y lo que está por vencer; después lo que falta cargar y, al final, lo que está al día. */
function porUrgencia(papers: Paper[], hoy: ISODate): Paper[] {
  const peso: Record<StatusTone, number> = { maintenance: 0, available: 1, off: 2, working: 3 };
  const de = (p: Paper) => peso[p.doc ? docStatus(p.doc, hoy).tone : "off"];
  return [...papers].sort((a, b) => de(a) - de(b));
}

/** En la tarjeta: un renglón por papel, con su icono, lo que le queda y su estado. Lleva a los papeles. */
export function PapersStrip({ machine, href, className }: { machine: Machine; href: string; className?: string }) {
  const docs = useExcavalData((d) => d.documents);
  const hoy = today();
  return (
    <Link
      href={href}
      className={cn("block rounded-md bg-surface px-3 py-2 transition-colors duration-150 hover:bg-surface-strong active:bg-surface-strong", className)}
    >
      <span className="sr-only">Papeles de {machine.code}: </span>
      {papersOf(machine, docs).map((p) => {
        const s = p.doc ? docStatus(p.doc, hoy) : { tone: "off" as const, label: "Sin cargar" };
        const Icon = STATE_ICON[s.tone];
        return (
          <span key={p.doc?.id ?? p.kind} className="flex min-h-9 items-center gap-2.5">
            <ExcavalIcon name={ICON[p.kind]} className="text-ink" />
            <span className="min-w-0 flex-1">
              <span className="flex items-center justify-between gap-2">
                <span className="truncate text-label font-medium text-ink">{p.kind === "POLIZA" ? "Póliza" : p.name}</span>
                <span className={cn("flex shrink-0 items-center gap-1 text-label font-semibold", TEXT[s.tone])}>
                  <Icon aria-hidden className="h-4 w-4" /> {s.label}
                </span>
              </span>
              {p.doc ? <ValidityBar expiresOn={p.doc.expiresOn} hoy={hoy} className="mt-0.5 h-1.5" /> : null}
            </span>
          </span>
        );
      })}
    </Link>
  );
}

/** En la ficha: una casilla por papel, con el archivo a la vista, lo que le queda y cómo renovarlo. */
export function PapersGrid({ machine, writer }: { machine: Machine; writer: boolean }) {
  const docs = useExcavalData((d) => d.documents);
  const { open } = usePanel();
  const hoy = today();
  const casilla = "flex flex-col gap-3 rounded-lg p-4";

  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {porUrgencia(papersOf(machine, docs), hoy).map((p) => {
        const subir = () => open({ kind: "documento", code: machine.code, docKind: p.kind, label: p.kind === "OTRO" ? (p.doc?.label ?? "") : undefined, renewal: Boolean(p.doc) });
        if (!p.doc) {
          return (
            <li key={p.kind} className={cn(casilla, "items-start justify-between border-2 border-dashed border-border-control")}>
              <span className="flex items-center gap-3">
                <ExcavalIcon name={ICON[p.kind]} className="h-10 w-10 text-ink" />
                <span>
                  <span className="block text-body font-semibold text-ink">{p.name}</span>
                  <span className="block text-meta text-text-2">Sin cargar. No podemos avisarte cuándo vence.</span>
                </span>
              </span>
              {writer ? (
                <Button type="button" variant="outline" className="w-full" onClick={subir}>
                  <Upload aria-hidden /> Subir {p.kind === "SOAT" ? "SOAT" : p.name.toLowerCase()}
                </Button>
              ) : null}
            </li>
          );
        }
        const s = docStatus(p.doc, hoy);
        return (
          <li key={p.doc.id} className={cn(casilla, "bg-paper shadow-card")}>
            <span className="flex items-center gap-3">
              <ExcavalIcon name={ICON[p.kind]} className="h-10 w-10 text-ink" />
              <span className="min-w-0">
                <span className="block text-body leading-snug font-semibold text-ink">{p.name}</span>
                <span className="block text-meta text-text-2">
                  {p.doc.expiresOn < hoy ? "Venció" : "Vence"} el {formatLongDate(p.doc.expiresOn)}
                </span>
              </span>
            </span>
            <span className="flex flex-col gap-2">
              <StatusBadge tone={s.tone} icon={STATE_ICON[s.tone]} className="self-start">
                {s.label}
              </StatusBadge>
              <ValidityBar expiresOn={p.doc.expiresOn} hoy={hoy} />
            </span>
            {p.kind !== "OTRO" && p.doc.label ? <span className="text-meta text-text-2">{p.doc.label}</span> : null}
            <span className="mt-auto flex flex-col gap-2">
              {p.doc.hasFile ? (
                <FilePreview
                  href={`/api/archivo/documento/${p.doc.id}`}
                  pdf={p.doc.isPdf}
                  label={p.doc.isPdf ? `Ver ${p.kind === "OTRO" ? "PDF" : `PDF: ${p.kind === "POLIZA" ? "póliza" : p.name}`}` : "Ver foto"}
                  className={p.doc.isPdf ? "h-12 lg:h-40" : "h-36 lg:h-40"}
                />
              ) : (
                <span className="flex items-center gap-2 text-meta text-text-2">
                  <ExcavalIcon name="sinfoto" className="text-ink" /> Sin archivo guardado
                </span>
              )}
              {writer ? (
                <Button type="button" variant={s.urgent ? "default" : "outline"} onClick={subir} aria-label={`Renovar ${p.name}`}>
                  <RefreshCw aria-hidden /> Renovar
                </Button>
              ) : null}
            </span>
          </li>
        );
      })}
      {writer ? (
        <li>
          <button
            type="button"
            onClick={() => open({ kind: "documento", code: machine.code })}
            className="flex h-full min-h-24 w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border-control p-4 text-body font-semibold text-ink transition-colors duration-150 hover:bg-paper active:bg-surface-strong"
          >
            <Plus aria-hidden className="h-6 w-6" /> Agregar otro papel
          </button>
        </li>
      ) : null}
    </ul>
  );
}
