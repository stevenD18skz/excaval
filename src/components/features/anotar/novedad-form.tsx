"use client";

import { useId, useState } from "react";
import { AlertTriangle, ShieldAlert, Wrench } from "lucide-react";
import { Textarea } from "./textarea";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { useExcavalData } from "@/lib/excaval/data-context";
import type { UploadedSupport } from "@/lib/excaval/actions";
import type { IncidentKind } from "@/lib/excaval/types";
import {
  ChoiceGrid,
  Field,
  FormBody,
  FormHeader,
  SubmitBar,
  SupportPicker,
  useSubmit,
  type SupportState,
} from "@/components/features/forms/form-kit";

export interface NovedadInput {
  kind: IncidentKind;
  description: string;
  stopped: boolean;
  file: UploadedSupport | null;
}

/** "Reportar novedad" (agy Fase 5 §3c). Lo usan el operario y la oficina. */
export function NovedadBody({
  subtitle,
  onSend,
}: {
  subtitle: string;
  onSend: (input: NovedadInput) => Promise<boolean>;
}) {
  const uid = useId();
  const { saving, tried, submit } = useSubmit();
  const [kind, setKind] = useState<IncidentKind | null>(null);
  const [stopped, setStopped] = useState<"si" | "no" | null>(null);
  const [text, setText] = useState("");
  const [file, setFile] = useState<SupportState>({ file: null, uploading: false });

  const errors = {
    kind: kind ? null : "Elige qué pasó.",
    stopped: stopped ? null : "Dinos si la máquina puede seguir trabajando.",
    text: file.file || text.trim().length >= 3 ? null : "Cuéntanos qué pasó o toma una foto.",
  };
  const valid = !errors.kind && !errors.stopped && !errors.text && !file.uploading;
  const grave = kind === "ACCIDENTE" || stopped === "no";

  return (
    <>
      <FormHeader title="Reportar novedad" subtitle={subtitle} />
      <FormBody>
        <Field label="¿Qué pasó?" error={tried ? errors.kind : null}>
          <ChoiceGrid<IncidentKind>
            label="¿Qué pasó?"
            columns={3}
            value={kind}
            onChange={setKind}
            options={[
              { value: "FALLA", label: "Falla mecánica", icon: <Wrench aria-hidden className="h-6 w-6" /> },
              { value: "DANO", label: "Daño en la máquina", icon: <AlertTriangle aria-hidden className="h-6 w-6" /> },
              { value: "ACCIDENTE", label: "Accidente", icon: <ShieldAlert aria-hidden className="h-6 w-6" /> },
            ]}
          />
        </Field>
        <Field label="¿La máquina puede seguir trabajando?" error={tried ? errors.stopped : null}>
          <ChoiceGrid<"si" | "no">
            label="¿La máquina puede seguir trabajando?"
            value={stopped}
            onChange={setStopped}
            options={[
              { value: "si", label: "Sí, sigue trabajando" },
              { value: "no", label: "No, toca pararla" },
            ]}
          />
        </Field>
        <Field label="Foto" optional>
          <SupportPicker label="Tomar foto" value={file} onChange={setFile} />
        </Field>
        <Field label="Cuéntanos qué pasó" optional={Boolean(file.file)} htmlFor={`${uid}-t`} error={tried ? errors.text : null}>
          <Textarea id={`${uid}-t`} value={text} onChange={(e) => setText(e.target.value)} placeholder="Ej: se reventó manguera hidráulica" />
        </Field>
        {grave ? (
          <p className="border-2 border-status-maintenance bg-status-maintenance-bg p-3 text-body font-semibold text-status-maintenance-text">
            Los socios recibirán un aviso en el celular de inmediato.
          </p>
        ) : null}
      </FormBody>
      <SubmitBar
        label="Enviar reporte ahora"
        saving={saving}
        disabled={file.uploading}
        onClick={() =>
          void submit(valid, () => onSend({ kind: kind!, description: text, stopped: stopped === "no", file: file.file }))
        }
      />
    </>
  );
}

/** Versión de la oficina, dentro del panel. */
export function NovedadForm({ code, onDone }: { code: string; onDone: () => void }) {
  const actions = useExcavalActions();
  const machine = useExcavalData((d) => d.machines.find((m) => m.code === code));
  return (
    <NovedadBody
      subtitle={`${code} · ${machine?.name ?? ""}`}
      onSend={(input) => actions.reportIncident({ machineCode: code, ...input }, onDone)}
    />
  );
}
