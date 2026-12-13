"use client";

import { useId, useState } from "react";
import { Textarea } from "./textarea";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { useExcavalData } from "@/lib/excaval/data-context";
import { INCIDENT_LABEL } from "@/lib/excaval/types";
import { Field, FormBody, FormHeader, SubmitBar, useSubmit } from "@/components/features/forms/form-kit";

/** Marcar una novedad del operario como atendida, con nota opcional. */
export function AtenderForm({ incidentId, onDone }: { incidentId: string; onDone: () => void }) {
  const uid = useId();
  const actions = useExcavalActions();
  const incident = useExcavalData((d) => d.incidents.find((i) => i.id === incidentId));
  const machine = useExcavalData((d) => d.machines.find((m) => m.code === incident?.machineCode));
  const { saving, submit } = useSubmit();
  const [note, setNote] = useState("");
  if (!incident) return null;
  return (
    <>
      <FormHeader
        title="Marcar novedad atendida"
        subtitle={`${INCIDENT_LABEL[incident.kind]} · ${incident.machineCode} ${machine?.name ?? ""}: ${
          incident.description.trim() ? `"${incident.description.trim()}"` : "sin comentario (ver foto)"
        }`}
      />
      <FormBody>
        <Field label="¿Qué se hizo?" optional htmlFor={`${uid}-n`}>
          <Textarea id={`${uid}-n`} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ej: se cambió la manguera en el taller" />
        </Field>
      </FormBody>
      <SubmitBar label="Marcar atendida" saving={saving} onClick={() => void submit(true, () => actions.resolveIncident(incidentId, note, onDone))} />
    </>
  );
}
