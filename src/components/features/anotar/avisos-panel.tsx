"use client";

import { FormBody, FormHeader } from "@/components/features/forms/form-kit";
import { EmptyState } from "@/components/shared/empty-state";
import { ListGroup } from "@/components/shared/list";
import { AVISO_GROUP_LABEL, countUrgentes, groupAvisos } from "@/lib/excaval/avisos";
import { useAvisos } from "@/lib/excaval/use-views";
import { useExcavalData } from "@/lib/excaval/data-context";
import { AvisoItem } from "./aviso-item";

/** La campana: la lista completa, agrupada (agy §1). Al resolver algo, sale de la lista. */
export function AvisosPanel() {
  const avisos = useAvisos();
  const role = useExcavalData((d) => d.me.role);
  const urgentes = countUrgentes(avisos);
  const groups = groupAvisos(avisos);

  return (
    <>
      <FormHeader title="Avisos" subtitle={urgentes ? `${urgentes} para atender` : undefined} />
      <FormBody ground>
        {groups.length === 0 ? (
          <EmptyState title="Todo al día" text="No hay nada vencido ni por aprobar, y todos los gastos tienen su foto." />
        ) : null}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        {groups.map(({ group, items }) => (
          <ListGroup
            key={group}
            title={group === "espera" && role !== "owner" ? "No aprobados" : AVISO_GROUP_LABEL[group]}
            meta={String(items.length)}
            tone={group === "vencido" ? "danger" : "default"}
          >
            {items.map((a) => (
              <AvisoItem key={a.key} aviso={a} />
            ))}
          </ListGroup>
        ))}
        </div>
      </FormBody>
    </>
  );
}
