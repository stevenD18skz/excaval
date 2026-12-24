"use client";

import { useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { Plate } from "@/components/shared/plate";
import { machineStatusLabel } from "@/components/shared/status-badge";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { useExcavalData } from "@/lib/excaval/data-context";
import {
  Field,
  FormBody,
  FormHeader,
  PartyPicker,
  SubmitBar,
  type PartyOption,
  useSubmit,
} from "@/components/features/forms/form-kit";

/** Poner una máquina a trabajar: con qué cliente y dónde. Los demás estados se cambian en su ficha. */
export function TrabajarForm({ code, onDone }: { code: string; onDone: () => void }) {
  const uid = useId();
  const actions = useExcavalActions();
  const machine = useExcavalData((d) => d.machines.find((m) => m.code === code));
  const clients = useExcavalData((d) => d.clients);
  const yaTrabaja = machine?.status === "WORKING";
  // Si ya trabaja, se parte de lo que hay: casi siempre cambia solo la obra.
  const actual = yaTrabaja ? clients.find((c) => c.name === machine.client) : undefined;
  const [client, setClient] = useState<PartyOption | null>(actual ? { id: actual.id, name: actual.name } : null);
  const [location, setLocation] = useState(yaTrabaja ? machine.location : "");
  const { saving, tried, submit: send } = useSubmit();
  if (!machine) return null;

  const errors = {
    client: client ? null : "Elige el cliente.",
    location: location.trim().length >= 3 ? null : "Escribe dónde va a trabajar la máquina.",
  };

  function submit() {
    void send(!(errors.client || errors.location), () =>
      actions.setMachineStatus(
        code,
        "WORKING",
        machineStatusLabel("WORKING"),
        { clientId: client!.id, clientName: client!.name, location },
        onDone
      )
    );
  }

  return (
    <>
      <FormHeader leading={<Plate>{machine.code}</Plate>} title={yaTrabaja ? "Cambiar cliente u obra" : "Poner a trabajar"} subtitle={machine.name} />
      <FormBody>
        <Field label="Cliente" error={tried ? errors.client : null}>
          <PartyPicker
            kind="client"
            options={clients.map((c) => ({ id: c.id, name: c.name, detail: c.contact || undefined }))}
            value={client}
            onChange={setClient}
            placeholder="Buscar cliente"
          />
        </Field>
        <Field label="Obra o ubicación" htmlFor={`${uid}-obra`} error={tried ? errors.location : null}>
          <Input
            id={`${uid}-obra`}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Ej: Vía Rionegro–La Ceja, K12"
          />
        </Field>
        {machine.status === "MAINTENANCE" ? (
          <p className="text-meta text-text-2">Se marcará como terminado el mantenimiento en curso.</p>
        ) : null}
      </FormBody>
      <SubmitBar saving={saving} label={yaTrabaja ? "Guardar cambio" : "Poner a trabajar"} onClick={submit} />
    </>
  );
}
