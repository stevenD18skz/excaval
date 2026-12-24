"use client";

import { useState } from "react";
import { AlertTriangle, Camera, ChevronDown, ChevronUp, Clock3, FileText, Gauge, Loader2, Plus, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { Segmented } from "@/components/shared/segmented";
import { DetailFigure, FactList } from "@/components/shared/detail";
import { ListGroup, ListRow } from "@/components/shared/list";
import { Plate } from "@/components/shared/plate";
import { ProgressBar } from "@/components/shared/progress-bar";
import { StatusBadge, type StatusTone } from "@/components/shared/status-badge";
import { SectionLabel } from "@/components/shared/section-label";
import { showErrorToast } from "@/components/layout/action-toast";
import { usePanel } from "@/components/features/anotar/panel-context";
import { useExcavalData } from "@/lib/excaval/data-context";
import { canWrite } from "@/lib/excaval/data";
import { machineFileUrl } from "@/lib/excaval/actions";
import { capitalize, daysBetween, formatShortDate, monthKey, monthName, today } from "@/lib/excaval/dates";
import { formatSigned, formatMoney } from "@/lib/excaval/money";
import { hourStats, periodRange, type Periodo } from "@/lib/excaval/rendimiento";
import { INCIDENT_LABEL, type Machine, type MachineDocument } from "@/lib/excaval/types";

const fmt = (n: number) => n.toLocaleString("es-CO", { maximumFractionDigits: 1 });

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

// ── Rentabilidad por hora ───────────────────────────────────────────────

export function PerHourBlock({ machine }: { machine: Machine }) {
  const invoices = useExcavalData((d) => d.invoices);
  const expenses = useExcavalData((d) => d.expenses);
  const readings = useExcavalData((d) => d.readings);
  const role = useExcavalData((d) => d.me.role);
  const { open } = usePanel();
  const [periodo, setPeriodo] = useState<Periodo>("mes");
  const hoy = today();
  const mes = monthKey(hoy);
  const { start, end } = periodRange(mes, periodo);
  const s = hourStats(machine.code, readings, invoices, expenses, start, end);
  const unit = machine.meterUnit ?? "h";
  const porUnidad = unit === "km" ? "por km" : "por hora";
  const periodoTxt = periodo === "mes" ? `en ${monthName(mes)}` : "en los últimos 3 meses";
  const todas = readings.filter((r) => r.machineCode === machine.code).sort((a, b) => b.date.localeCompare(a.date));
  const ultimas = todas.slice(0, 3);
  const nombreMedidor = unit === "km" ? "kilometraje" : "horómetro";

  return (
    <section className="flex flex-col gap-3">
      <Segmented
        label="Periodo"
        value={periodo}
        onChange={(v) => setPeriodo(v as Periodo)}
        options={[
          { value: "mes", label: "Este mes" },
          { value: "trimestre", label: "Últimos 3 meses" },
        ]}
      />
      {s.perUnit !== null ? (
        <DetailFigure
          label={`${s.perUnit >= 0 ? "Dejó" : "Perdió"} ${porUnidad} ${periodoTxt}`}
          value={formatSigned(s.perUnit)}
          sub={`En total ${s.neta >= 0 ? "dejó" : "perdió"} ${formatMoney(Math.abs(s.neta))}`}
        />
      ) : (
        <>
          <DetailFigure
            label={`${s.neta >= 0 ? "Facturó más de lo que gastó" : "Gastó más de lo que facturó"} ${periodoTxt}`}
            value={formatSigned(s.neta)}
            sub={`Facturó ${formatMoney(s.ingresos)} · Gastó ${formatMoney(s.egresos)}`}
          />
          <div className="rounded-lg bg-status-available-bg p-4 text-ink">
            <p className="text-body font-bold">
              {s.worked === 0 ? `Sin avance ${periodoTxt} (0 ${unit})` : `Faltan lecturas del ${nombreMedidor} ${periodoTxt}`}
            </p>
            <p className="text-meta">
              {s.worked === 0
                ? `El ${nombreMedidor} no se movió: no hay ${unit === "km" ? "kilómetros" : "horas"} para repartir.`
                : s.from !== null || todas.some((r) => r.date < start)
                  ? `Anota la lectura de hoy para ver cuánto deja ${porUnidad}.`
                  : `Anota al menos dos lecturas para ver cuánto deja ${porUnidad}.`}
            </p>
          </div>
        </>
      )}
      {s.perUnit !== null ? (
        <FactList
          items={[
            { label: unit === "km" ? "Km recorridos" : "Horas trabajadas", value: `${fmt(s.worked!)} ${unit}` },
            { label: `Ingreso ${porUnidad}`, value: formatMoney(s.ingresoPorUnidad!) },
            { label: `Costo ${porUnidad}`, value: formatMoney(s.costoPorUnidad!) },
          ]}
        />
      ) : null}
      <p className="text-meta text-text-2">
        Calculado con lo facturado y los gastos asignados a esta máquina en el periodo. No incluye el sueldo del operario.
      </p>
      <div>
        <SectionLabel as="h3">Últimas lecturas</SectionLabel>
        {ultimas.length === 0 ? (
          <p className="mt-2 text-meta text-text-2">Todavía no hay lecturas registradas.</p>
        ) : (
          <ul className="mt-2 flex flex-col gap-1">
            {ultimas.map((r, i) => {
              const prev = todas[i + 1];
              return (
                <li key={r.date} className="flex min-h-12 items-center justify-between border-b border-divider text-meta text-ink">
                  <span>
                    {formatShortDate(r.date)} · {r.by}
                  </span>
                  <span className="tabular font-semibold">
                    {fmt(r.reading)} {unit}
                    {prev ? ` (+ ${fmt(r.reading - prev.reading)})` : ""}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
        {canWrite(role) ? (
          <Button type="button" variant="outline" className="mt-2 w-full" onClick={() => open({ kind: "horometro", code: machine.code })}>
            <Gauge aria-hidden /> Anotar {unit === "km" ? "kilometraje" : "horómetro"}
          </Button>
        ) : null}
      </div>
    </section>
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
              <li key={d.id} className="flex flex-col gap-2 rounded-lg border border-divider p-3">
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
            <p className="text-body font-bold">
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

/** Ranking "lo que deja por hora", separando maquinaria (h) y volquetas (km) (objeción 4 de agy). */
export function CompareByHour() {
  const machines = useExcavalData((d) => d.machines);
  const invoices = useExcavalData((d) => d.invoices);
  const expenses = useExcavalData((d) => d.expenses);
  const readings = useExcavalData((d) => d.readings);
  const hoy = today();
  const mes = monthKey(hoy);
  const { start, end } = periodRange(mes, "mes");
  const rows = machines.map((m) => ({ m, s: hourStats(m.code, readings, invoices, expenses, start, end) }));
  const sinLecturas = rows.filter((r) => r.s.perUnit === null);
  const grupos = [
    { unit: "h", titulo: "Maquinaria" },
    { unit: "km", titulo: "Volquetas" },
  ]
    .map((g) => ({
      ...g,
      items: rows
        .filter((r) => r.s.perUnit !== null && (r.m.meterUnit ?? "h") === g.unit)
        .sort((a, b) => b.s.perUnit! - a.s.perUnit!),
    }))
    .filter((g) => g.items.length > 0);

  const detalle = (code: string) => `/maquinas?vista=hora&maquina=${code}&mtab=rendimiento`;

  return (
    <>
      {grupos.length === 0 ? (
        <EmptyState
          title={`Faltan lecturas del horómetro en ${monthName(mes)}`}
          text="Con dos lecturas por máquina en el mes ya se puede comparar cuánto deja por hora."
        />
      ) : null}
      {grupos.map((g) => {
        const max = Math.max(...g.items.map((i) => Math.abs(i.s.perUnit!)), 1);
        return (
          <ListGroup key={g.unit} title={g.titulo} meta={capitalize(monthName(mes))}>
            {g.items.map(({ m, s }) => {
              const gana = s.perUnit! >= 0;
              return (
                <ListRow
                  key={m.code}
                  href={detalle(m.code)}
                  leading={<Plate size="lg">{m.code}</Plate>}
                  title={m.name}
                  sub={`${fmt(s.worked!)} ${g.unit} en el mes`}
                  note={
                    <>
                      <span
                        className={cn(
                          "tabular block text-section font-bold",
                          s.perUnit === 0 ? "text-ink" : gana ? "text-status-working-text" : "text-status-maintenance-text"
                        )}
                      >
                        {formatSigned(s.perUnit!)} por {g.unit === "km" ? "km" : "hora"}
                      </span>
                      <ProgressBar pct={(Math.abs(s.perUnit!) / max) * 100} tone={gana ? "in" : "loss"} className="mt-1.5" />
                    </>
                  }
                />
              );
            })}
          </ListGroup>
        );
      })}
      {sinLecturas.length > 0 ? (
        <ListGroup title="Les faltan lecturas" meta={capitalize(monthName(mes))}>
          {sinLecturas.map(({ m, s }) => (
            <ListRow
              key={m.code}
              href={detalle(m.code)}
              leading={<Plate size="lg">{m.code}</Plate>}
              title={m.name}
              sub={s.worked === 0 ? "No avanzó este mes" : undefined}
              className="items-center"
            />
          ))}
        </ListGroup>
      ) : null}
      <p className="px-1 text-meta text-text-2">No incluye el sueldo del operario.</p>
    </>
  );
}
