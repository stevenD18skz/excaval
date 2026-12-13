"use client";

import { BellOff } from "lucide-react";
import { FormHeader } from "@/components/features/forms/form-kit";
import { AVISO_GROUP_LABEL, groupAvisos } from "@/lib/excaval/avisos";
import { useAvisos } from "@/lib/excaval/use-views";
import { useExcavalData } from "@/lib/excaval/data-context";
import { AvisoItem } from "./aviso-item";

/** La campana: la lista completa, agrupada (agy §1). Al resolver algo, sale de la lista. */
export function AvisosPanel() {
  const avisos = useAvisos();
  const role = useExcavalData((d) => d.me.role);
  const groups = groupAvisos(avisos);

  return (
    <>
      <FormHeader title="Avisos" subtitle={avisos.length ? `${avisos.length} para atender` : undefined} />
      <div className="flex flex-col gap-5 p-4">
        {groups.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-8 text-center">
            <BellOff aria-hidden className="h-8 w-8 text-text-2" />
            <p className="text-section font-semibold text-ink">Sin avisos pendientes</p>
            <p className="text-body text-text-2">
              No hay nada vencido, nada por aprobar y todos los gastos tienen soporte.
            </p>
          </div>
        ) : (
          groups.map(({ group, items }) => (
            <section key={group} aria-label={AVISO_GROUP_LABEL[group]}>
              <h3 className="text-meta font-semibold text-text-2">
                {group === "espera" && role !== "owner" ? "No aprobados" : AVISO_GROUP_LABEL[group]} · {items.length}
              </h3>
              <ul className="mt-2 flex flex-col gap-2">
                {items.map((a) => (
                  <AvisoItem key={a.key} aviso={a} />
                ))}
              </ul>
            </section>
          ))
        )}
      </div>
    </>
  );
}
