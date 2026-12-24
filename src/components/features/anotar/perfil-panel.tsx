"use client";

import { FormBody, FormHeader } from "@/components/features/forms/form-kit";
import { PushSettings } from "@/components/features/avisos/push-settings";
import { ListGroup, ListRow } from "@/components/shared/list";
import { LogoutButton } from "@/components/layout/logout-button";
import { useExcavalData } from "@/lib/excaval/data-context";
import { ROLE_LABEL } from "@/lib/excaval/data";

/** Menú de perfil (D-009): "Cerrar sesión" a 2 toques, para no tocarlo por accidente. */
export function PerfilPanel() {
  const me = useExcavalData((d) => d.me);
  const members = useExcavalData((d) => d.members);

  return (
    <>
      <FormHeader title={me.name} subtitle={me.role === "accountant" ? "Contador, solo consulta" : ROLE_LABEL[me.role]} />
      <FormBody ground>
        <ListGroup>
          <ListRow href="/resumen?ver=mes" title="Detalle y cierre del mes" sub="Descargar, imprimir o cerrar" className="items-center" />
        </ListGroup>
        <PushSettings />
        {me.role === "owner" && members.length > 0 ? (
          <div>
            <ListGroup title="Quién puede entrar">
              {members.map((m) => (
                <ListRow
                  key={`${m.name}-${m.role}`}
                  title={m.name}
                  sub={`${ROLE_LABEL[m.role]}${m.active ? "" : ", inactivo"}`}
                  className="min-h-12"
                />
              ))}
            </ListGroup>
            <p className="mt-2 px-1 text-meta text-text-2">Para crear o cambiar usuarios, pídeselo a quien administra el sistema.</p>
          </div>
        ) : null}
        <LogoutButton />
      </FormBody>
    </>
  );
}
