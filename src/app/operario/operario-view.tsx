"use client";

import { useId, useMemo, useState } from "react";
import { ChevronRight, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { ExcavalIcon } from "@/components/icons/excaval-icon";
import { Input } from "@/components/ui/input";
import { Plate } from "@/components/shared/plate";
import { StatusBadge, machineStatusLabel } from "@/components/shared/status-badge";
import { Brand } from "@/components/layout/brand";
import { Hero } from "@/components/layout/hero";
import { EmptyState } from "@/components/shared/empty-state";
import { ListGroup, ListRow } from "@/components/shared/list";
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
import { perform, requestIdFor } from "@/lib/excaval/use-actions";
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
      <header className="sticky top-0 z-20 flex min-h-[72px] items-center justify-between gap-3 bg-ink pr-3 pl-4 text-paper">
        <h1 className="flex min-w-0 items-center gap-3 text-section leading-tight font-semibold">
          {m ? <Plate size="lg">{m.code}</Plate> : null}
          {m ? <span className="min-w-0">{m.name}</span> : <Brand />}
          {m ? null : <span className="sr-only">, mi máquina</span>}
        </h1>
        <button
          type="button"
          aria-label={`${initials(me.name)}, tu cuenta`}
          onClick={() => abrir("perfil")}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md border border-ink-line bg-ink-soft font-heading text-section font-bold text-accent-500"
        >
          {initials(me.name)}
        </button>
      </header>
      <main>
        <div className="page flex w-full flex-col gap-6 pt-2 pb-10 [--page-w:560px] [&>*:not(.band)]:mx-auto [&>*:not(.band)]:w-full [&>.band>*]:mx-auto">
          {!m ? (
            <>
              <EmptyState
                title="No tienes máquina asignada"
                text="Pídele a un socio o a la secretaria que te asigne tu máquina para empezar a anotar."
              />
              <LogoutButton />
            </>
          ) : (
            <>
              <Hero
                label={`Último ${km ? "kilometraje" : "horómetro"}`}
                value={m.meter_reading !== null ? `${fmt(m.meter_reading)} ${unit}` : "Sin lectura"}
                sub={lastReading ? (lastReading.read_on === today() ? `Anotado: ${cuando(lastReading.created_at)}` : `Lectura del ${formatShortDate(lastReading.read_on)}`) : undefined}
              >
                <p className="mt-3 flex items-start gap-2 text-meta text-text-on-dark">
                  <MapPin aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    {machineStatusLabel(m.status)}. {m.location}
                  </span>
                </p>
              </Hero>
              <div className="flex flex-col gap-2.5">
                <BigButton
                  primary
                  icon={<ExcavalIcon name="horometro" className="h-9 w-9 [--icon-2:var(--accent-500)]" />}
                  title={km ? "Anotar kilometraje" : "Anotar horómetro"}
                  sub="Al terminar el turno"
                  onClick={() => abrir("horometro")}
                />
                <BigButton
                  icon={<ExcavalIcon name="acpm" className="h-9 w-9" />}
                  title="Anotar tanqueo"
                  sub="Foto del recibo y galones"
                  onClick={() => abrir("tanqueo")}
                />
                <BigButton
                  icon={<ExcavalIcon name="novedad" className="h-9 w-9" />}
                  title="Reportar novedad"
                  sub="Daño, falla o accidente"
                  onClick={() => abrir("novedad")}
                />
              </div>

              {reportes.length === 0 ? (
                <EmptyState title="Todavía no has enviado reportes" text="Aquí verás lo que anotes y si ya lo revisaron." />
              ) : (
                <ListGroup title="Lo último que enviaste">
                  {reportes.map((r) => (
                    <ListRow
                      key={r.at + r.text}
                      title={r.text}
                      sub={("when" in r && typeof r.when === "string" ? r.when : null) ?? cuando(r.at)}
                      note={<StatusBadge tone={r.badge.tone}>{r.badge.label}</StatusBadge>}
                    />
                  ))}
                </ListGroup>
              )}
            </>
          )}
      </div>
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
            <FormBody ground>
              <PushSettings />
              <LogoutButton />
            </FormBody>
          </>
        ) : null}
      </FormOverlay>
    </ExcavalDataProvider>
  );
}

function BigButton({
  primary = false,
  icon,
  title,
  sub,
  onClick,
}: {
  primary?: boolean;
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
        "flex min-h-22 w-full items-center gap-4 rounded-lg p-4 text-left transition-colors duration-150",
        primary ? "bg-accent-500 text-ink ring-[1.5px] ring-ink ring-inset hover:bg-accent-400 active:bg-accent-600" : "bg-paper text-ink shadow-card hover:bg-surface active:bg-surface-strong"
      )}
    >
      {icon}
      <span className="min-w-0 flex-1">
        <span className="block text-section font-semibold">{title}</span>
        <span className={cn("mt-0.5 block text-body", primary ? "text-ink" : "text-text-2")}>{sub}</span>
      </span>
      <ChevronRight aria-hidden className="h-6 w-6 shrink-0" />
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
  const [confirmadoPara, setConfirmadoPara] = useState("");
  const clave = `${value}|${dia}`;
  const confirmado = confirmadoPara === clave;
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
            className="tabular h-16 font-heading text-figure font-semibold"
            autoFocus
          />
        </Field>
        {salto ? (
          <label className="flex min-h-12 items-center gap-3 rounded-lg bg-status-available-bg p-3 text-body text-ink">
            <input type="checkbox" className="h-6 w-6 shrink-0" checked={confirmado} onChange={(e) => setConfirmadoPara(e.target.checked ? clave : "")} />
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
  const [confirmadoPara, setConfirmadoPara] = useState("");
  const clave = gal;
  const confirmado = confirmadoPara === clave;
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
        <Field label="Foto del recibo" hint={file.file ? undefined : "Sin foto, un socio tendrá que pedírtela."}>
          <SupportPicker label="Tomar foto del recibo" value={file} onChange={setFile} big />
        </Field>
        <Field label="¿Cuántos galones tanqueaste?" htmlFor={`${uid}-g`} error={tried ? errors.gal : null}>
          <Input id={`${uid}-g`} inputMode="decimal" value={gal} onChange={(e) => setGal(e.target.value.replace(/[^\d.,]/g, ""))} className="h-14" />
        </Field>
        {muchos ? (
          <label className="flex min-h-12 items-center gap-3 rounded-lg bg-status-available-bg p-3 text-body text-ink">
            <input type="checkbox" className="h-6 w-6 shrink-0" checked={confirmado} onChange={(e) => setConfirmadoPara(e.target.checked ? clave : "")} />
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
          void submit(!errors.gal && !errors.amount && !file.uploading, () => {
            const key = `tanqueo:${code}`;
            const requestId = requestIdFor(key, { gallons, amount, file: file.file });
            return perform({
              key,
              call: () => operatorFuel(code, gallons, amount, requestId, file.file),
              onSuccess: (_, id) => {
                onDone();
                showActionToast("Tanqueo enviado. Los socios lo verán por revisar.", undefined, id);
              },
            });
          })
        }
      />
    </>
  );
}
