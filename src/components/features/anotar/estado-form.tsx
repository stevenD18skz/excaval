"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Plate } from "@/components/shared/plate";
import { MachineStatusControl } from "@/components/features/machines/machine-status-control";
import { machineStatusLabel } from "@/components/shared/status-badge";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { useExcavalData } from "@/lib/excaval/data-context";
import type { MachineStatus } from "@/lib/excaval/types";
import {
  Field,
  FormBody,
  PartyPicker,
  SubmitBar,
  type PartyOption,
  useSubmit,
} from "@/components/features/forms/form-kit";

/**
 * Cambiar estado en 2 toques (agy §8): "Disponible" se aplica de una;
 * "Trabajando" pide cliente y obra; "En taller" abre el formulario del taller.
 */
export function EstadoForm({
  code,
  preset,
  onDone,
}: {
  code: string;
  preset?: MachineStatus;
  onDone: () => void;
}) {
  const uid = useId();
  const router = useRouter();
  const actions = useExcavalActions();
  const machine = useExcavalData((d) => d.machines.find((m) => m.code === code));
  const clients = useExcavalData((d) => d.clients);
  const [target, setTarget] = useState<MachineStatus | null>(preset ?? null);
  const [client, setClient] = useState<PartyOption | null>(null);
  const [location, setLocation] = useState("");
  const { saving, tried, submit: send } = useSubmit();
  if (!machine) return null;

  function pick(status: MachineStatus) {
    if (!machine) return;
    if (status === "AVAILABLE") {
      actions.setMachineStatus(code, status, machineStatusLabel(status), undefined, onDone);
      return;
    }
    if (status === "MAINTENANCE") {
      if (machine.status === "MAINTENANCE") return onDone();
      onDone();
      router.push(`/maquinas?mantenimiento=${encodeURIComponent(code)}`);
      return;
    }
    setTarget("WORKING");
  }

  const errors = {
    client: client ? null : "Elige el cliente.",
    location: location.trim().length >= 3 ? null : "Escribe dónde va a trabajar la máquina.",
  };

  function submit() {
    void send(!(errors.client || errors.location || !client), () =>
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
      <div className="flex min-h-16 items-center gap-2.5 border-b border-divider py-3 pr-16 pl-4">
        <Plate variant="dark">{machine.code}</Plate>
        <span className="text-body font-semibold text-ink">Cambiar estado · {machine.name}</span>
      </div>
      <FormBody>
        <MachineStatusControl status={target ?? machine.status} onChange={pick} />
        {target === "WORKING" ? (
          <>
            <p className="text-section font-semibold text-ink">¿Dónde va a trabajar?</p>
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
          </>
        ) : null}
      </FormBody>
      {target === "WORKING" ? <SubmitBar saving={saving} label="Poner a trabajar" onClick={submit} /> : null}
    </>
  );
}
