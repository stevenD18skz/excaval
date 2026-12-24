"use client";

import { Clock3, Lock, LockOpen } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { CompanyResults } from "@/components/features/resultados/company-results";
import { MonthDetail } from "@/components/features/resultados/month-detail";
import { MachineResults } from "@/components/features/machines/machine-results";
import { MonthStepper } from "@/components/shared/month-stepper";
import { Segmented } from "@/components/shared/segmented";
import { StatusBadge } from "@/components/shared/status-badge";
import { useExcavalData } from "@/lib/excaval/data-context";
import { capitalize, monthKey, monthYearLabel, parseMonth, shiftMonth, today } from "@/lib/excaval/dates";
import { useUrlParams } from "@/lib/excaval/use-url-params";

/** Resultados (D-050): cómo le fue a la empresa, cuánto dejó cada máquina y el detalle del mes con su cierre. */
export function ResumenView() {
  const { params, set } = useUrlParams("/resumen");
  const role = useExcavalData((d) => d.me.role);
  const closures = useExcavalData((d) => d.closures);
  const actual = monthKey(today());
  const mes = parseMonth(params.get("mes"), actual);
  // El contador viene a revisar y descargar: entra directo al detalle.
  const inicial = role === "accountant" ? "mes" : "empresa";
  const ver = params.get("ver") ?? inicial;
  const setMes = (next: string) => set({ mes: next === actual ? null : next });
  const cerrado = closures.some((c) => c.month === mes && !c.reopenedAt);

  return (
    <PageShell title="Resultados" back={{ href: "/dashboard", label: "Inicio" }}>
      <Segmented
        band
        label="Sección de resultados"
        value={ver}
        onChange={(v) => set({ ver: v === inicial ? null : v })}
        options={[
          { value: "empresa", label: "Empresa" },
          { value: "maquinas", label: "Máquinas" },
          { value: "mes", label: "Detalle" },
        ]}
        className="lg:w-[520px] print:hidden"
      />
      <MonthStepper
        label={
          <>
            {capitalize(monthYearLabel(mes))}
            {mes === actual ? (
              <StatusBadge tone="off" icon={Clock3}>
                En curso
              </StatusBadge>
            ) : cerrado ? (
              <StatusBadge tone="working" icon={Lock}>
                Cerrado
              </StatusBadge>
            ) : (
              <StatusBadge tone="off" icon={LockOpen}>
                Abierto
              </StatusBadge>
            )}
          </>
        }
        prevLabel="Mes anterior"
        nextLabel="Mes siguiente"
        onPrev={() => setMes(shiftMonth(mes, -1))}
        onNext={() => setMes(shiftMonth(mes, 1))}
        nextDisabled={mes >= actual}
      />
      {ver === "mes" ? <MonthDetail mes={mes} /> : ver === "maquinas" ? <MachineResults month={mes} /> : <CompanyResults mes={mes} />}
    </PageShell>
  );
}
