"use client";

import { useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { Plate } from "@/components/shared/plate";
import {
  ChoiceGrid,
  Field,
  FormBody,
  FormHeader,
  MoneyInput,
  SubmitBar,
  SupportPicker,
  useSubmit,
  type SupportState,
} from "@/components/features/forms/form-kit";
import { useExcavalData } from "@/lib/excaval/data-context";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";

const DAY_OPTIONS = ["1", "2", "3", "5", "8", "15"].map((d) => ({ value: d, label: d === "1" ? "1 día" : `${d} días` }));

/** Enviar una máquina al taller: qué le pasa, cuántos días y, si ya se pagó algo, cuánto. */
export function MaintenanceForm({ code, onDone }: { code: string; onDone: () => void }) {
  const uid = useId();
  const actions = useExcavalActions();
  const machine = useExcavalData((d) => d.machines.find((m) => m.code === code));
  const [reason, setReason] = useState("");
  const [days, setDays] = useState("3");
  const [cost, setCost] = useState(0);
  const [support, setSupport] = useState<SupportState>({ file: null, uploading: false });
  const { saving, tried, submit } = useSubmit();
  if (!machine) return null;

  const error = reason.trim().length > 2 ? null : "Escribe qué le pasa a la máquina.";

  return (
    <>
      <FormHeader leading={<Plate>{machine.code}</Plate>} title="Enviar a taller" subtitle={machine.name} />
      <FormBody>
        <Field label="¿Qué le pasa?" htmlFor={`${uid}-motivo`} error={tried ? error : null}>
          <Input
            id={`${uid}-motivo`}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Ej: cambio de orugas"
          />
        </Field>
        <Field label="¿Cuántos días va a estar parada?">
          <ChoiceGrid label="Días en taller" value={days} onChange={setDays} options={DAY_OPTIONS} />
        </Field>
        <Field
          label="¿Ya pagaste algo?"
          optional
          htmlFor={`${uid}-costo`}
          hint="Se anota como gasto de reparaciones. Si el taller todavía no ha cobrado, déjalo vacío."
        >
          <MoneyInput id={`${uid}-costo`} value={cost} onChange={setCost} />
        </Field>
        {cost > 0 ? (
          <Field label="Foto de la factura del taller" optional>
            <SupportPicker label="Tomar foto de la factura" value={support} onChange={setSupport} />
          </Field>
        ) : null}
      </FormBody>
      <SubmitBar
        label="Enviar a taller"
        saving={saving}
        disabled={support.uploading}
        onClick={() =>
          void submit(!error && !support.uploading, () =>
            actions.startMaintenance(
              {
                machineCode: machine.code,
                reason: reason.trim(),
                estimatedDays: Number(days),
                cost,
                hasInvoice: support.file !== null,
                support: cost > 0 ? support.file : null,
              },
              onDone
            )
          )
        }
      />
    </>
  );
}
