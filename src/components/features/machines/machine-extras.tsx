"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Camera, ChevronDown, ChevronUp, Clock3, FileText, Gauge, Loader2, Plus, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/shared/segmented";
import { StatusBadge, type StatusTone } from "@/components/shared/status-badge";
import { SectionLabel } from "@/components/shared/section-label";
import { showErrorToast } from "@/components/layout/action-toast";
import { usePanel } from "@/components/features/anotar/panel-context";
import { useExcavalData } from "@/lib/excaval/data-context";
import { canWrite } from "@/lib/excaval/data";
import { machineFileUrl } from "@/lib/excaval/actions";
import { capitalize, daysBetween, formatShortDate, monthKey, monthName, today } from "@/lib/excaval/dates";
import { formatMoney } from "@/lib/excaval/money";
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
        <div className="bg-ink p-4 text-paper">
          <span className="text-label font-semibold text-accent-500">
            {s.perUnit >= 0 ? "Dejó" : "Perdió"} {porUnidad} {periodoTxt}
          </span>
          <div className="tabular font-heading text-title font-bold">
            {s.perUnit >= 0 ? "+ " : "− "}
            {formatMoney(Math.abs(s.perUnit))} / {unit}
          </div>
          <div className="text-meta text-text-on-dark">
            Trabajó {fmt(s.worked!)} {unit} {periodoTxt} · Total:{" "}
            <span className="whitespace-nowrap">
              {s.neta >= 0 ? "+ " : "− "}
              {formatMoney(Math.abs(s.neta))}
            </span>
          </div>
        </div>
      ) : (
        <>
          <div className="bg-ink p-4 text-paper">
            <span className="text-label font-semibold text-accent-500">
              {s.neta >= 0 ? "Facturó más de lo que gastó" : "Gastó más de lo que facturó"} {periodoTxt}
            </span>
            <div className="tabular font-heading text-title font-bold">
              {s.neta >= 0 ? "+ " : "− "}
              {formatMoney(Math.abs(s.neta))}
            </div>
            <div className="text-meta text-text-on-dark">
              Facturó {formatMoney(s.ingresos)} · Gastó {formatMoney(s.egresos)}
            </div>
          </div>
          <div className="border-2 border-status-available-border bg-status-available-bg p-3">
            {s.worked === 0 ? (
              <>
                <p className="text-body font-semibold text-ink">Sin avance {periodoTxt} (0 {unit})</p>
                <p className="text-meta text-ink">El {nombreMedidor} no se movió: no hay {unit === "km" ? "kilómetros" : "horas"} para repartir.</p>
              </>
            ) : (
              <>
                <p className="text-body font-semibold text-ink">
                  Faltan lecturas del {nombreMedidor} {periodoTxt}
                </p>
                <p className="text-meta text-ink">
                  {s.from !== null || todas.some((r) => r.date < start)
                    ? `Anota la lectura de hoy para ver cuánto deja ${porUnidad}.`
                    : `Anota al menos dos lecturas para ver cuánto deja ${porUnidad}.`}
                </p>
              </>
            )}
            {canWrite(role) ? (
              <Button type="button" className="mt-2" onClick={() => open({ kind: "horometro", code: machine.code })}>
                <Gauge aria-hidden /> Anotar {nombreMedidor} ahora
              </Button>
            ) : null}
          </div>
        </>
      )}
      {s.perUnit !== null ? (
        <dl className="flex flex-col border border-divider">
          {[
            {
              label: unit === "km" ? "Km recorridos" : "Horas trabajadas",
              tone: "text-text-2",
              value: `${fmt(s.worked!)} ${unit}`,
              sub: `${fmt(s.from!)} a ${fmt(s.to!)} ${unit}`,
            },
            {
              label: `Ingreso ${porUnidad}`,
              tone: "text-status-working-text",
              value: `${formatMoney(s.ingresoPorUnidad!)} / ${unit}`,
              sub: `Facturó ${formatMoney(s.ingresos)}`,
            },
            {
              label: `Costo ${porUnidad}`,
              tone: "text-status-maintenance-text",
              value: `${formatMoney(s.costoPorUnidad!)} / ${unit}`,
              sub: `Gastó ${formatMoney(s.egresos)}`,
            },
          ].map((row) => (
            <div key={row.label} className="flex items-center justify-between gap-3 border-b border-divider p-3 last:border-b-0">
              <dt>
                <span className={cn("block text-label font-semibold", row.tone)}>{row.label}</span>
                <span className="block text-meta text-text-2">{row.sub}</span>
              </dt>
              <dd className="tabular text-right text-body font-bold text-ink">{row.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      <p className="text-meta text-text-2">
        Calculado con lo facturado y los gastos asignados a esta máquina en el periodo. No incluye el sueldo del operario.
      </p>
      <div>
        <SectionLabel>Últimas lecturas</SectionLabel>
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
        <div className="border border-dashed border-border-control p-4">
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
              <li key={d.id} className="flex flex-col gap-2 border border-divider p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-body font-semibold text-ink">
                    <FileText aria-hidden className="h-5 w-5" /> {d.name}
                  </span>
                  <StatusBadge tone={s.tone} icon={s.tone === "maintenance" ? AlertTriangle : s.tone === "available" ? Clock3 : undefined}>
                    {s.label}
                  </StatusBadge>
                </div>
                <p className="text-meta text-text-2">
                  Vence el {formatShortDate(d.expiresOn)} {d.expiresOn.slice(0, 4)}
                  {d.kind !== "OTRO" && d.label ? ` · ${d.label}` : ""}
                </p>
                <div className="flex flex-wrap gap-2">
                  {d.hasFile ? <MachineFileButton kind="documento" id={d.id} /> : <StatusBadge tone="maintenance">Sin foto</StatusBadge>}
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

export function MachineIncidents({ machine }: { machine: Machine }) {
  const incidents = useExcavalData((d) => d.incidents.filter((i) => i.machineCode === machine.code && !i.resolved));
  const role = useExcavalData((d) => d.me.role);
  const { open } = usePanel();
  const router = useRouter();
  const writer = canWrite(role);
  if (incidents.length === 0 && !writer) return null;
  return (
    <section className="flex flex-col gap-2">
      <SectionLabel>Novedades</SectionLabel>
      {incidents.map((i) => (
        <div key={i.id} className={cn("flex flex-col gap-2 border-2 p-3", i.stopped || i.kind === "ACCIDENTE" ? "border-status-maintenance" : "border-status-available-border")}>
          <StatusBadge tone={i.stopped || i.kind === "ACCIDENTE" ? "maintenance" : "available"} className="w-fit">
            {INCIDENT_LABEL[i.kind]} · {i.stopped ? "Máquina parada" : "Sigue trabajando"}
          </StatusBadge>
          <p className="text-body text-ink">
            {i.description.trim() ? <>&quot;{i.description.trim()}&quot;</> : "Sin comentario (ver foto)"}
          </p>
          <p className="text-meta text-text-2">
            Reportó {i.by} · {capitalize(formatShortDate(i.at.slice(0, 10)))}
          </p>
          <div className="flex flex-wrap gap-2">
            {i.hasPhoto ? <MachineFileButton kind="novedad" id={i.id} /> : null}
            {writer ? (
              <>
                <Button type="button" variant="outline" onClick={() => router.push(`/maquinas?mantenimiento=${machine.code}`)}>
                  Enviar a taller
                </Button>
                <Button type="button" onClick={() => open({ kind: "atender", incidentId: i.id })}>
                  Marcar atendida
                </Button>
              </>
            ) : null}
          </div>
        </div>
      ))}
      {writer ? (
        <Button type="button" variant="outline" onClick={() => open({ kind: "novedad", code: machine.code })}>
          <AlertTriangle aria-hidden /> Reportar novedad
        </Button>
      ) : null}
    </section>
  );
}


/** "Horómetro 14.820 h · 164 h este mes" en las tarjetas (agy Fase 5 §1e). */
export function MeterLine({ machine }: { machine: Machine }) {
  const readings = useExcavalData((d) => d.readings);
  const unit = machine.meterUnit ?? "h";
  const hoy = today();
  const { start, end } = periodRange(monthKey(hoy), "mes");
  const own = readings.filter((r) => r.machineCode === machine.code);
  const before = own.filter((r) => r.date < start).sort((a, b) => a.date.localeCompare(b.date)).pop();
  const inside = own.filter((r) => r.date >= start && r.date < end).sort((a, b) => a.date.localeCompare(b.date));
  const base = before ?? inside[0];
  const last = inside[inside.length - 1];
  const worked = last && base && last !== base ? last.reading - base.reading : null;
  const nombre = unit === "km" ? "Kilometraje" : "Horómetro";
  return (
    <p className="text-meta text-text-2">
      {nombre} {machine.hours}
      {" · "}
      {worked !== null ? `${fmt(worked)} ${unit} este mes` : inside.length === 1 ? "1 lectura este mes" : "sin lecturas este mes"}
    </p>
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
    { unit: "h", titulo: "Maquinaria (por hora)" },
    { unit: "km", titulo: "Volquetas (por km)" },
  ]
    .map((g) => ({
      ...g,
      items: rows
        .filter((r) => r.s.perUnit !== null && (r.m.meterUnit ?? "h") === g.unit)
        .sort((a, b) => b.s.perUnit! - a.s.perUnit!),
    }))
    .filter((g) => g.items.length > 0);

  return (
    <div className="flex flex-col gap-4">
      <p className="text-body font-semibold text-ink">{capitalize(monthName(mes))}: lo que deja cada máquina</p>
      {grupos.length === 0 ? (
        <div className="border border-dashed border-border-control p-4">
          <p className="text-section font-semibold text-ink">Faltan lecturas del horómetro este mes</p>
          <p className="text-body text-text-2">Con dos lecturas por máquina en el mes ya se puede comparar cuánto deja por hora.</p>
        </div>
      ) : null}
      {grupos.map((g) => {
        const max = Math.max(...g.items.map((i) => Math.abs(i.s.perUnit!)), 1);
        return (
          <section key={g.unit}>
            <SectionLabel>{g.titulo}</SectionLabel>
            <ul className="mt-2 flex flex-col gap-2">
              {g.items.map(({ m, s }) => (
                <li key={m.code}>
                  <Link
                    href={`/maquinas?vista=hora&maquina=${m.code}&mtab=rendimiento`}
                    className="flex min-h-16 flex-col gap-1 border border-divider p-3 hover:bg-surface"
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-body font-semibold text-ink">
                        {m.code} · {m.name}
                      </span>
                      <span
                        className={cn(
                          "tabular shrink-0 text-body font-bold",
                          s.perUnit! >= 0 ? "text-status-working-text" : "text-status-maintenance-text"
                        )}
                      >
                        {s.perUnit! >= 0 ? "+ " : "− "}
                        {formatMoney(Math.abs(s.perUnit!))} / {g.unit}
                      </span>
                    </span>
                    <span aria-hidden className="h-2 border border-ink bg-paper">
                      <span
                        className={cn("block h-full", s.perUnit! >= 0 ? "bg-status-working" : "bg-status-maintenance")}
                        style={{ width: `${Math.round((Math.abs(s.perUnit!) / max) * 100)}%` }}
                      />
                    </span>
                    <span className="text-meta text-text-2">
                      {fmt(s.worked!)} {g.unit} · Ingreso {formatMoney(s.ingresoPorUnidad!)}/{g.unit} · Costo{" "}
                      {formatMoney(s.costoPorUnidad!)}/{g.unit}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {sinLecturas.length > 0 ? (
        <section>
          <SectionLabel>Sin lecturas suficientes en {monthName(mes)}</SectionLabel>
          <ul className="mt-2 flex flex-wrap gap-2">
            {sinLecturas.map(({ m, s }) => (
              <li key={m.code}>
                <Link
                  href={`/maquinas?vista=hora&maquina=${m.code}&mtab=rendimiento`}
                  className="flex min-h-12 items-center border border-border-control px-3 text-meta font-semibold text-ink hover:bg-surface"
                >
                  {m.code} · {m.name}
                  {s.worked === 0 ? " · 0 " + (m.meterUnit ?? "h") : ""}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <p className="text-meta text-text-2">No incluye el sueldo del operario.</p>
    </div>
  );
}
