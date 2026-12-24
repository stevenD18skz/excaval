"use client";

import { useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { useExcavalData } from "@/lib/excaval/data-context";
import { daysBetween, formatShortDate, today } from "@/lib/excaval/dates";
import { parseReading } from "@/lib/excaval/rendimiento";
import { Field, FormBody, FormHeader, SubmitBar, useSubmit } from "@/components/features/forms/form-kit";

const fmt = (n: number) => n.toLocaleString("es-CO", { maximumFractionDigits: 1 });

/** Anotar horómetro / kilometraje (agy Fase 5 §1b–c). La lectura no puede bajar. */
export function HorometroForm({ code, onDone }: { code: string; onDone: () => void }) {
  const uid = useId();
  const actions = useExcavalActions();
  const machine = useExcavalData((d) => d.machines.find((m) => m.code === code));
  const readings = useExcavalData((d) => d.readings.filter((r) => r.machineCode === code));
  const { saving, tried, submit } = useSubmit();
  const [value, setValue] = useState("");
  const [date, setDate] = useState(today());
  const [confirmadoPara, setConfirmadoPara] = useState("");
  if (!machine) return null;

  const unit = machine.meterUnit ?? "h";
  const km = unit === "km";
  const sorted = [...readings].sort((a, b) => b.date.localeCompare(a.date));
  // Lectura anterior: la de un día anterior (la del mismo día se corrige al guardar).
  const last = sorted.find((r) => r.date < date) ?? sorted.find((r) => r.date === date);
  const prevDay = sorted.find((r) => r.date < date);
  const next = [...sorted].reverse().find((r) => r.date > date);
  const reading = parseReading(value);
  const valid = value.trim() !== "" && Number.isFinite(reading) && reading > 0;
  const delta = valid && last ? reading - last.reading : null;
  // La confirmación vale para ese número y esa fecha: si cambian, se vuelve a pedir.
  const clave = `${value}|${date}`;
  const confirmado = confirmadoPara === clave;
  const dias = last ? Math.max(1, daysBetween(last.date, date)) : 1;
  const salto = delta !== null && delta > (km ? 1000 : 24) * dias;

  const error = !valid
    ? "Escribe la lectura que marca el tablero."
    : prevDay && reading < prevDay.reading
      ? `La lectura no puede ser menor a la anterior (${fmt(prevDay.reading)} ${unit}). Revisa el número del tablero.`
      : next && reading > next.reading
        ? `Para esa fecha la lectura debe estar entre ${prevDay ? fmt(prevDay.reading) : "0"} y ${fmt(next.reading)} ${unit}.`
        : salto && !confirmado
        ? "Confirma que el número está bien."
        : null;

  return (
    <>
      <FormHeader title={km ? "Anotar kilometraje" : "Anotar horómetro"} subtitle={`${machine.code} · ${machine.name}`} />
      <FormBody>
        <div className="rounded-lg border border-divider bg-surface p-3 text-body text-ink">
          {last ? (
            <>
              Última lectura: <strong className="tabular">{fmt(last.reading)} {unit}</strong>
              <span className="block text-meta text-text-2">
                {formatShortDate(last.date)} · anotó {last.by}
              </span>
            </>
          ) : (
            "Primera lectura de esta máquina."
          )}
        </div>
        <Field
          label={km ? "Kilometraje actual (km)" : "Lectura actual del reloj (h)"}
          htmlFor={`${uid}-l`}
          error={tried ? error : null}
          hint={
            delta !== null && delta === 0
              ? "La lectura es igual a la anterior (+ 0). Úsalo solo si la máquina no trabajó."
              : delta !== null && delta > 0
                ? `Avance desde la última lectura: + ${fmt(delta)} ${unit}`
                : undefined
          }
        >
          <Input
            id={`${uid}-l`}
            inputMode={km ? "numeric" : "decimal"}
            value={value}
            onChange={(e) => setValue(e.target.value.replace(/[^\d.,]/g, ""))}
            className="tabular h-14"
            autoFocus
          />
        </Field>
        {salto ? (
          <label className="flex min-h-12 items-center gap-3 rounded-lg bg-status-available-bg p-3 text-body text-ink">
            <input type="checkbox" className="h-6 w-6 shrink-0" checked={confirmado} onChange={(e) => setConfirmadoPara(e.target.checked ? clave : "")} />
            Son {fmt(delta!)} {unit} en {dias} día{dias === 1 ? "" : "s"}. Confirmo que el número está bien.
          </label>
        ) : null}
        <Field label="Fecha" htmlFor={`${uid}-f`}>
          <Input id={`${uid}-f`} type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value || today())} />
        </Field>
      </FormBody>
      <SubmitBar
        label={readings.length === 0 ? "Guardar lectura inicial" : valid ? `Guardar lectura (${fmt(reading)} ${unit})` : "Guardar lectura"}
        saving={saving}
        onClick={() =>
          void submit(!error, () => actions.recordReading(code, reading, unit, delta, date === today() ? undefined : date, onDone))
        }
      />
    </>
  );
}
