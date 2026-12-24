"use client";

import { useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { useExcavalData } from "@/lib/excaval/data-context";
import { today } from "@/lib/excaval/dates";
import { DOCUMENT_KIND_LABEL, type DocumentKind } from "@/lib/excaval/types";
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

/** Agregar o renovar un documento de la máquina (agy Fase 5 §2a). Foto primero. */
export function DocumentoForm({
  code,
  kind: initialKind,
  label: initialLabel,
  renewal = false,
  onDone,
}: {
  code: string;
  kind?: DocumentKind;
  label?: string;
  /** Reemplaza al que ya estaba. Sin esto, se guarda como nuevo aunque el tipo venga elegido. */
  renewal?: boolean;
  onDone: () => void;
}) {
  const uid = useId();
  const actions = useExcavalActions();
  const machine = useExcavalData((d) => d.machines.find((m) => m.code === code));
  const { saving, tried, submit } = useSubmit();
  const [file, setFile] = useState<SupportState>({ file: null, uploading: false });
  const [kind, setKind] = useState<DocumentKind | null>(initialKind ?? null);
  const [label, setLabel] = useState(initialLabel ?? "");
  const [expires, setExpires] = useState("");
  if (!machine) return null;

  const errors = {
    kind: kind ? null : "Elige el tipo de documento.",
    label: kind === "OTRO" && !label.trim() ? "Escribe qué documento es." : null,
    expires: expires ? null : "Elige la fecha de vencimiento.",
  };
  const valid = !errors.kind && !errors.label && !errors.expires && !file.uploading;

  return (
    <>
      <FormHeader title={renewal ? "Renovar documento" : "Agregar documento"} subtitle={`${machine.code} · ${machine.name}`} />
      <FormBody>
        <Field label="Foto o PDF del documento" optional>
          <SupportPicker label="Tomar foto del documento" value={file} onChange={setFile} />
        </Field>
        <Field label="Tipo de documento" error={tried ? errors.kind : null}>
          <ChoiceGrid<DocumentKind>
            label="Tipo de documento"
            value={kind}
            onChange={setKind}
            options={(["SOAT", "TECNOMECANICA", "POLIZA", "OTRO"] as DocumentKind[]).map((k) => ({
              value: k,
              label: DOCUMENT_KIND_LABEL[k],
            }))}
          />
        </Field>
        <Field
          label={kind === "OTRO" ? "Nombre del documento" : "Número o aseguradora"}
          optional={kind !== "OTRO"}
          htmlFor={`${uid}-n`}
          error={tried ? errors.label : null}
        >
          <Input
            id={`${uid}-n`}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={kind === "OTRO" ? "Ej: Tarjeta de propiedad" : "Ej: Sura · Póliza 45012"}
          />
        </Field>
        <Field
          label="¿Cuándo vence?"
          htmlFor={`${uid}-v`}
          error={tried ? errors.expires : null}
        >
          <Input id={`${uid}-v`} type="date" value={expires} onChange={(e) => setExpires(e.target.value)} className="h-14" />
        </Field>
        {expires && expires < today() ? (
          <p className="rounded-lg bg-status-available-bg p-3 text-body text-ink">
            Esta fecha ya pasó: el documento quedará como vencido y saldrá en los avisos.
          </p>
        ) : null}
      </FormBody>
      <SubmitBar
        label={renewal ? "Guardar renovación" : "Guardar documento"}
        saving={saving}
        disabled={file.uploading}
        onClick={() =>
          void submit(valid, () =>
            actions.addDocument({ machineCode: code, kind: kind!, label, expiresOn: expires, file: file.file }, renewal, onDone)
          )
        }
      />
    </>
  );
}
