"use client";

import { FormBody, FormHeader } from "@/components/features/forms/form-kit";
import { PushSettings } from "@/components/features/avisos/push-settings";
import { ExcavalIcon } from "@/components/icons/excaval-icon";
import { MenuCard } from "@/components/shared/menu-card";
import { LogoutButton } from "@/components/layout/logout-button";
import { useExcavalData } from "@/lib/excaval/data-context";
import { ROLE_LABEL } from "@/lib/excaval/data";
import { monthKey, monthName, today } from "@/lib/excaval/dates";
import { initials } from "@/lib/excaval/format";
import { plural } from "@/lib/utils";

/** Tu cuenta (D-056): una tarjeta por tema, con su icono y lo que hay adentro. El detalle se abre al tocarla. */
export function PerfilPanel() {
  const me = useExcavalData((d) => d.me);
  const members = useExcavalData((d) => d.members);

  return (
    <>
      <FormHeader
        title={me.name}
        subtitle={me.role === "accountant" ? "Contador, solo consulta" : ROLE_LABEL[me.role]}
        leading={
          <span aria-hidden className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md bg-accent-500 font-heading text-title font-bold text-ink">
            {initials(me.name)}
          </span>
        }
      />
      <FormBody ground>
        <div className="flex flex-col gap-3">
          <MenuCard
            href="/resumen?ver=empresa"
            icon={<ExcavalIcon name="resultados" />}
            title="Resultados de la empresa"
            sub={`Cómo va ${monthName(monthKey(today()))}, con gráficas`}
          />
          <MenuCard href="/resumen?ver=mes" icon={<ExcavalIcon name="documento" />} title="Detalle y cierre del mes" sub="Descargar, imprimir o cerrar" />
          <PushSettings />
          {me.role === "owner" && members.length > 0 ? (
            <MenuCard icon={<ExcavalIcon name="clientes" />} title="Quién puede entrar" sub={plural(members.length, "persona", "personas")}>
              <ul className="divide-y divide-divider">
                {members.map((m) => (
                  <li key={`${m.name}-${m.role}`} className="flex min-h-12 items-center justify-between gap-3 px-4 py-2">
                    <span className="text-body font-semibold text-ink">{m.name}</span>
                    <span className="shrink-0 text-meta text-text-2">
                      {ROLE_LABEL[m.role]}
                      {m.active ? "" : ", inactivo"}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="border-t border-divider px-4 py-3 text-meta text-text-2">
                Para crear o cambiar usuarios, pídeselo a quien administra el sistema.
              </p>
            </MenuCard>
          ) : null}
          <LogoutButton />
        </div>
      </FormBody>
    </>
  );
}
