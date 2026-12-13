"use client";

import Link from "next/link";
import { ChevronRight, Users } from "lucide-react";
import { PushSettings } from "@/components/features/avisos/push-settings";
import { FormHeader } from "@/components/features/forms/form-kit";
import { LogoutButton } from "@/components/layout/logout-button";
import { useExcavalData } from "@/lib/excaval/data-context";
import { ROLE_LABEL } from "@/lib/excaval/data";

/** Menú de perfil (D-009): "Cerrar sesión" a 2 toques, para no tocarlo por accidente. */
export function PerfilPanel() {
  const me = useExcavalData((d) => d.me);
  const members = useExcavalData((d) => d.members);

  return (
    <>
      <FormHeader
        title={me.name}
        subtitle={me.role === "accountant" ? "Contador · Solo consulta" : ROLE_LABEL[me.role]}
      />
      <div className="flex flex-col gap-5 p-4">
        <PushSettings />
        <Link
          href="/resumen"
          className="flex min-h-12 items-center justify-between border border-border-control px-3 text-body font-semibold text-ink hover:bg-surface"
        >
          Resumen del mes <ChevronRight aria-hidden className="h-5 w-5" />
        </Link>
        {me.role === "owner" && members.length > 0 ? (
          <section aria-label="Usuarios de la empresa">
            <h3 className="flex items-center gap-2 text-meta font-semibold text-text-2">
              <Users aria-hidden className="h-4 w-4" /> Usuarios de la empresa
            </h3>
            <ul className="mt-2 divide-y divide-divider border border-border-control">
              {members.map((m) => (
                <li key={`${m.name}-${m.role}`} className="flex min-h-12 items-center justify-between px-3 py-2">
                  <span className="text-body font-semibold text-ink">{m.name}</span>
                  <span className="text-meta text-text-2">
                    {ROLE_LABEL[m.role]} · {m.active ? "Activo" : "Inactivo"}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-meta text-text-2">
              Para crear o cambiar usuarios, pídeselo a quien administra el sistema.
            </p>
          </section>
        ) : null}
        <div className="border border-ink bg-ink">
          <LogoutButton variant="panel" />
        </div>
      </div>
    </>
  );
}
