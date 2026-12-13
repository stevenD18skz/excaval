"use client";

import { useId, useMemo, useState } from "react";
import { AlertTriangle, Fuel, Gauge, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Plate } from "@/components/shared/plate";
import { StatusBadge, machineStatusIcon, machineStatusLabel, machineStatusTone } from "@/components/shared/status-badge";
import { HazardTape } from "@/components/layout/hazard-tape";
import { LogoutButton } from "@/components/layout/logout-button";
import { showActionToast } from "@/components/layout/action-toast";
import { PushSettings } from "@/components/features/avisos/push-settings";
import { NovedadBody } from "@/components/features/anotar/novedad-form";
import {
  ChoiceGrid,
  Field,
  FormBody,
  FormHeader,
  FormOverlay,
  MoneyInput,
  SubmitBar,
  SupportPicker,
  useSubmit,
  type SupportState,
} from "@/components/features/forms/form-kit";
import { ExcavalDataProvider } from "@/lib/excaval/data-context";
import type { ExcavalData } from "@/lib/excaval/data";
import { operatorFuel, recordMeterReading, reportIncident } from "@/lib/excaval/actions";
import { newRequestId, perform } from "@/lib/excaval/use-actions";
import { initials } from "@/lib/excaval/format";
import { addDays, daysBetween, formatShortDate, today } from "@/lib/excaval/dates";
import { parseReading } from "@/lib/excaval/rendimiento";
import { INCIDENT_LABEL, type IncidentKind, type MachineStatus } from "@/lib/excaval/types";

export interface OperatorHome {
  machine: {
    id: string;
    code: string;
    name: string;
    type: string;
    meter_reading: number | null;
    meter_unit: "h" | "km";
    status: MachineStatus;
    location: string;
  } | null;
  readings: { read_on: string; reading: number; created_at: string }[];
  fuel: { concept: string; amount_cop: number; created_at: string; paper_support: boolean; estado: "por_revisar" | "revisado" | "rechazado" }[];
  incidents: { kind: IncidentKind; description: string; created_at: string; machine_stopped: boolean; atendida: boolean }[];
}

type Hoja = null | "horometro" | "tanqueo" | "novedad" | "perfil";

const fmt = (n: number) => n.toLocaleString("es-CO", { maximumFractionDigits: 1 });
const bogota = new Intl.DateTimeFormat("es-CO", { timeZone: "America/Bogota", hour: "numeric", minute: "2-digit", hour12: true });
const bogotaDay = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota", year: "numeric", month: "2-digit", day: "2-digit" });
function cuando(ts: string): string {
  const d = new Date(ts);
  const day = bogotaDay.format(d);
  return `${day === today() ? "Hoy" : formatShortDate(day)} ${bogota.format(d)}`;
}

/** El operario no tiene el panel de la oficina: se le da solo lo mínimo (su empresa) para subir fotos. */
function minimalData(me: { name: string; orgId: string; userId: string }): ExcavalData {
  return {
    me: { ...me, role: "operator" },
    invoices: [], payments: [], expenses: [], machines: [], clients: [], payroll: [], maintenanceRecords: [], quotes: [],
    payables: [], reviews: [], rejections: [], suppliers: [], members: [], attachments: [], closures: [],
    readings: [], documents: [], incidents: [],
  };
}

/**
 * Pantalla única del operario (agy Fase 5 §3): su máquina y tres botones
 * enormes. Sin menú, sin campana, sin plata de la empresa.
 */
export function OperarioView({ me, home }: { me: { name: string; orgId: string; userId: string }; home: OperatorHome }) {
  const [hoja, setHoja] = useState<Hoja>(null);
  const [instance, setInstance] = useState(0);
  const data = useMemo(() => minimalData(me), [me]);
  const m = home.machine;
  const unit = m?.meter_unit ?? "h";
  const km = unit === "km";
  const lastReading = home.readings[0];
  const abrir = (h: Hoja) => {
    setInstance((n) => n + 1);
    setHoja(h);
  };

  const reportes = [
    ...home.readings.map((r, i) => ({
      // Una lectura de otro día se muestra con su fecha, no con la hora en que se anotó.
      at: r.read_on === today() ? r.created_at : r.read_on,
      when: r.read_on === today() ? undefined : formatShortDate(r.read_on),
      text: `${km ? "Kilometraje" : "Horómetro"} ${fmt(r.reading)} ${unit}${home.readings[i + 1] ? ` (+ ${fmt(r.reading - home.readings[i + 1].reading)})` : ""}`,
      badge: { tone: "working" as const, label: "Guardado" },
    })),
    ...home.fuel.map((f) => ({
      at: f.created_at,
      text: `${f.concept.replace(/ · .*$/, "")}${f.paper_support ? " · Con foto" : " · Sin foto"}`,
      badge:
        f.estado === "por_revisar"
          ? { tone: "available" as const, label: "Por revisar" }
          : f.estado === "rechazado"
            ? { tone: "maintenance" as const, label: "No aprobado" }
            : { tone: "working" as const, label: "Revisado" },
    })),
    ...home.incidents.map((i) => ({
      at: i.created_at,
      text: `${INCIDENT_LABEL[i.kind]}: ${i.description.trim() || "Sin comentario (ver foto)"}`,
      badge: i.atendida ? { tone: "working" as const, label: "Atendida" } : { tone: "available" as const, label: "Reportada" },
    })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 5);

  return (
    <ExcavalDataProvider value={data}>
      <header className="sticky top-0 z-20 bg-ink">
        <div className="flex h-16 items-center justify-between px-4">
          <span className="flex items-center gap-2">
            <span className="font-heading text-figure font-semibold tracking-[.14em] text-accent-500">EXCAVAL</span>
            {m ? <Plate>{m.code}</Plate> : null}
          </span>
          <button
            type="button"
            aria-label="Tu cuenta"
            onClick={() => abrir("perfil")}
            className="flex h-12 w-12 items-center justify-center border border-ink-dim bg-ink-soft font-sans text-section font-bold text-accent-500"
          >
            {initials(me.name)}
          </button>
        </div>
        <HazardTape />
      </header>

      <main className="mx-auto flex w-full max-w-[560px] flex-col gap-4 px-4 py-4 pb-10">
        {!m ? (
          <div className="flex flex-col gap-3 border-2 border-ink p-4">
            <h1 className="text-section font-semibold text-ink">No tienes máquina asignada</h1>
            <p className="text-body text-ink">Pídele a un socio o a la secretaria que te asigne tu máquina para empezar a anotar.</p>
            <div className="bg-ink">
              <LogoutButton variant="panel" />
            </div>
          </div>
        ) : (
          <>
            <section className="flex flex-col gap-1 border-2 border-ink p-3">
              <h1 className="text-section font-semibold text-ink">{m.name}</h1>
              <div className="flex flex-wrap items-center gap-2">
                <Plate variant="dark">{m.code}</Plate>
                <StatusBadge tone={machineStatusTone(m.status)} icon={machineStatusIcon(m.status)}>
                  {machineStatusLabel(m.status)}
                </StatusBadge>
              </div>
              <p className="flex items-center gap-1.5 text-meta text-text-2">
                <MapPin aria-hidden className="h-4 w-4" /> {m.location}
              </p>
              <p className="text-body font-bold text-ink">
                Último {km ? "kilometraje" : "horómetro"}: {m.meter_reading !== null ? `${fmt(m.meter_reading)} ${unit}` : "sin dato"}
                {lastReading ? <span className="font-normal text-text-2"> ({cuando(lastReading.created_at)})</span> : null}
              </p>
            </section>

            <div className="flex flex-col gap-3">
              <BigButton
                tone="primary"
                icon={<Gauge aria-hidden className="h-8 w-8" />}
                title={km ? "Anotar kilometraje" : "Anotar horómetro"}
                sub={m.meter_reading !== null ? `Última lectura: ${fmt(m.meter_reading)} ${unit}` : "Primera lectura"}
                onClick={() => abrir("horometro")}
              />
              <BigButton
                tone="plain"
                icon={<Fuel aria-hidden className="h-8 w-8" />}
                title="Anotar tanqueo"
                sub="Foto del recibo y galones"
                onClick={() => abrir("tanqueo")}
              />
              <BigButton
                tone="danger"
                icon={<AlertTriangle aria-hidden className="h-8 w-8" />}
                title="Reportar novedad"
                sub="Daño, falla o accidente con foto"
                onClick={() => abrir("novedad")}
              />
            </div>

            <section>
              <h2 className="text-meta font-semibold text-text-2">Últimos reportes</h2>
              {reportes.length === 0 ? (
                <p className="mt-2 text-body text-text-2">
                  Todavía no has enviado reportes. Usa los botones de arriba cuando termines turno o tanquees.
                </p>
              ) : (
                <ul className="mt-2 flex flex-col gap-2">
                  {reportes.map((r) => (
                    <li key={r.at + r.text} className="flex items-center justify-between gap-2 border border-divider p-3">
                      <span className="min-w-0">
                        <span className="block text-meta text-text-2">{("when" in r && typeof r.when === "string" ? r.when : null) ?? cuando(r.at)}</span>
                        <span className="block text-body text-ink">{r.text}</span>
                      </span>
                      <StatusBadge tone={r.badge.tone} className="shrink-0">
                        {r.badge.label}
                      </StatusBadge>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </main>

      <FormOverlay open={hoja !== null} onOpenChange={(o) => (o ? null : setHoja(null))}>
        {m && hoja === "horometro" ? (
          <HorometroOperario key={instance} code={m.code} unit={unit} readings={home.readings} onDone={() => setHoja(null)} />
        ) : null}
        {m && hoja === "tanqueo" ? <TanqueoForm key={instance} code={m.code} onDone={() => setHoja(null)} /> : null}
        {m && hoja === "novedad" ? (
          <NovedadBody
            key={instance}
            subtitle={`${m.code} · ${m.name}`}
            onSend={(input) =>
              perform({
                key: `novedad:${m.code}`,
                call: () => reportIncident({ machineCode: m.code, ...input }),
                onSuccess: (_, id) => {
                  setHoja(null);
                  showActionToast(
                    input.kind === "ACCIDENTE" || input.stopped ? "Novedad enviada. Ya le avisamos a los socios." : "Novedad enviada.",
                    undefined,
                    id
                  );
                },
              })
            }
          />
        ) : null}
        {hoja === "perfil" ? (
          <>
            <FormHeader title={me.name} subtitle="Operario" />
            <FormBody>
              <PushSettings />
              <div className="border border-ink bg-ink">
                <LogoutButton variant="panel" />
              </div>
            </FormBody>
          </>
        ) : null}
      </FormOverlay>
    </ExcavalDataProvider>
  );
}

function BigButton({
  tone,
  icon,
  title,
  sub,
  onClick,
}: {
  tone: "primary" | "plain" | "danger";
  icon: React.ReactNode;
  title: string;
  sub: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex min-h-[84px] w-full items-center gap-4 border-2 p-4 text-left",
        tone === "primary" && "border-ink bg-accent-500 text-ink",
        tone === "plain" && "border-ink bg-paper text-ink",
        tone === "danger" && "border-status-maintenance bg-status-maintenance-bg text-status-maintenance-text"
      )}
    >
      {icon}
      <span className="flex flex-col">
        <span className="text-section leading-tight font-bold">{title}</span>
        <span className="text-meta">{sub}</span>
      </span>
    </button>
  );
}

function HorometroOperario({
  code,
  unit,
  readings,
  onDone,
}: {
  code: string;
  unit: "h" | "km";
  readings: OperatorHome["readings"];
  onDone: () => void;
}) {
  const uid = useId();
  const { saving, tried, submit } = useSubmit();
  const [value, setValue] = useState("");
  const [dia, setDia] = useState<"hoy" | "ayer">("hoy");
  const [confirmado, setConfirmado] = useState(false);
  const hoy = today();
  const date = dia === "hoy" ? hoy : addDays(hoy, -1);
  const sorted = [...readings].sort((a, b) => b.read_on.localeCompare(a.read_on));
  // La lectura del mismo día se corrige; se compara con la del día anterior más cercano.
  const prev = sorted.find((r) => r.read_on < date);
  const next = [...sorted].reverse().find((r) => r.read_on > date);
  const last = sorted[0];
  const reading = parseReading(value);
  const valid = Number.isFinite(reading) && reading > 0;
  const delta = valid && prev ? reading - Number(prev.reading) : null;
  const dias = prev ? Math.max(1, daysBetween(prev.read_on, date)) : 1;
  const salto = delta !== null && delta > (unit === "km" ? 1000 : 24) * dias;
  const error = !valid
    ? "Escribe el número que marca el reloj."
    : prev && reading < Number(prev.reading)
      ? `La lectura no puede ser menor a la anterior (${fmt(Number(prev.reading))} ${unit}). Revisa el número del tablero.`
      : next && reading > Number(next.reading)
        ? `Para ayer la lectura no puede pasar de ${fmt(Number(next.reading))} ${unit}, que ya se anotó hoy.`
        : salto && !confirmado
          ? "Confirma que el número está bien."
          : null;

  return (
    <>
      <FormHeader
        title={unit === "km" ? "Anotar kilometraje" : "Anotar horómetro"}
        subtitle={last ? `Última lectura: ${fmt(Number(last.reading))} ${unit}` : "Primera lectura"}
      />
      <FormBody>
        <Field
          label={unit === "km" ? "¿Qué kilometraje marca?" : "¿Qué número marca el reloj?"}
          htmlFor={`${uid}-l`}
          error={tried ? error : null}
          hint={delta !== null && delta >= 0 ? `+ ${fmt(delta)} ${unit} desde la lectura anterior` : undefined}
        >
          <Input
            id={`${uid}-l`}
            inputMode="decimal"
            value={value}
            onChange={(e) => setValue(e.target.value.replace(/[^\d.,]/g, ""))}
            className="tabular h-16 font-heading text-figure font-bold"
            autoFocus
          />
        </Field>
        {salto ? (
          <label className="flex min-h-12 items-center gap-3 border-2 border-status-available-border bg-status-available-bg p-3 text-body text-ink">
            <input type="checkbox" className="h-6 w-6 shrink-0" checked={confirmado} onChange={(e) => setConfirmado(e.target.checked)} />
            Son {fmt(delta!)} {unit} en {dias} día{dias === 1 ? "" : "s"}. Confirmo que el número está bien.
          </label>
        ) : null}
        <Field label="¿De qué día es la lectura?">
          <ChoiceGrid<"hoy" | "ayer">
            label="¿De qué día es la lectura?"
            value={dia}
            onChange={setDia}
            options={[
              { value: "hoy", label: "Hoy" },
              { value: "ayer", label: "Ayer (no tenía señal)" },
            ]}
          />
        </Field>
      </FormBody>
      <SubmitBar
        label="Guardar lectura"
        saving={saving}
        onClick={() =>
          void submit(!error, () =>
            perform({
              key: `horometro:${code}`,
              call: () => recordMeterReading(code, reading, dia === "hoy" ? undefined : date),
              onSuccess: (_, id) => {
                onDone();
                showActionToast(`Lectura guardada (${fmt(reading)} ${unit}).`, undefined, id);
              },
            })
          )
        }
      />
    </>
  );
}

function TanqueoForm({ code, onDone }: { code: string; onDone: () => void }) {
  const uid = useId();
  const { saving, tried, submit } = useSubmit();
  const [file, setFile] = useState<SupportState>({ file: null, uploading: false });
  const [gal, setGal] = useState("");
  const [amount, setAmount] = useState(0);
  const [requestId] = useState(newRequestId);
  const [confirmado, setConfirmado] = useState(false);
  const gallons = Number(gal.replace(",", "."));
  const muchos = Number.isFinite(gallons) && gallons > 300;
  const errors = {
    gal: !(Number.isFinite(gallons) && gallons > 0)
      ? "Escribe cuántos galones tanqueaste."
      : muchos && !confirmado
        ? "Confirma que el número está bien."
        : null,
    amount: amount > 0 ? null : "Escribe el valor del recibo.",
  };

  return (
    <>
      <FormHeader title="Anotar tanqueo" subtitle="Lo revisa un socio antes de contarlo como gasto." />
      <FormBody>
        <Field label="Foto del recibo" hint={file.file ? undefined : "Sin foto quedará marcado Sin soporte."}>
          <SupportPicker label="Tomar foto del recibo" value={file} onChange={setFile} big />
        </Field>
        <Field label="¿Cuántos galones tanqueaste?" htmlFor={`${uid}-g`} error={tried ? errors.gal : null}>
          <Input id={`${uid}-g`} inputMode="decimal" value={gal} onChange={(e) => setGal(e.target.value.replace(/[^\d.,]/g, ""))} className="h-14" />
        </Field>
        {muchos ? (
          <label className="flex min-h-12 items-center gap-3 border-2 border-status-available-border bg-status-available-bg p-3 text-body text-ink">
            <input type="checkbox" className="h-6 w-6 shrink-0" checked={confirmado} onChange={(e) => setConfirmado(e.target.checked)} />
            Son {gal} galones. Confirmo que el número está bien.
          </label>
        ) : null}
        <Field label="Valor del recibo" htmlFor={`${uid}-v`} error={tried ? errors.amount : null}>
          <MoneyInput id={`${uid}-v`} value={amount} onChange={setAmount} />
        </Field>
      </FormBody>
      <SubmitBar
        label="Guardar tanqueo"
        saving={saving}
        disabled={file.uploading}
        onClick={() =>
          void submit(!errors.gal && !errors.amount && !file.uploading, () =>
            perform({
              key: `tanqueo:${code}`,
              call: () => operatorFuel(code, gallons, amount, requestId, file.file),
              onSuccess: (_, id) => {
                onDone();
                showActionToast("Tanqueo enviado. Los socios lo verán por revisar.", undefined, id);
              },
            })
          )
        }
      />
    </>
  );
}
