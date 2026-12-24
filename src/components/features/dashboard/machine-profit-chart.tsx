import Link from "next/link";
import { cn } from "@/lib/utils";
import type { MachineFinancials } from "@/lib/excaval/aggregates";
import { formatMoneyShort } from "@/lib/excaval/money";
import { SectionLabel } from "@/components/shared/section-label";
import { ProgressBar } from "@/components/shared/progress-bar";
import { Plate } from "@/components/shared/plate";

interface MachineProfitChartProps {
  data: MachineFinancials[];
  className?: string;
}

/** Rendimiento por máquina: ranking de ganancia neta, ordenado de mejor a peor. */
export function MachineProfitChart({ data, className }: MachineProfitChartProps) {
  const ranked = [...data]
    .filter((m) => m.ingresos > 0 || m.egresos > 0)
    .sort((a, b) => b.neta - a.neta);
  const maxAbs = Math.max(...ranked.map((m) => Math.abs(m.neta)), 1);

  return (
    <div className={cn("flex flex-col", className)}>
      <SectionLabel>Rendimiento por máquina</SectionLabel>

      <p className="mt-2 text-meta text-text-2">
        Lo que facturó cada máquina menos lo que se gastó en ella. Verde: deja plata. Rojo: todavía no
        cubre sus gastos.
      </p>

      {ranked.length === 0 ? (
        <p className="mt-3 text-meta text-text-3">
          Todavía no hay facturas ni salidas asignadas a una máquina.
        </p>
      ) : (
        <div className="mt-3 flex flex-col gap-3">
          {ranked.map((m) => {
            const positive = m.neta >= 0;
            const barPct = Math.round((Math.abs(m.neta) / maxAbs) * 100);
            return (
              <Link
                key={m.code}
                href={`/maquinas?maquina=${m.code}`}
                className="flex flex-col gap-1 py-1 hover:bg-surface"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-1.5">
                    <Plate>{m.code}</Plate>
                    <span className="truncate text-meta font-semibold text-ink">{m.name}</span>
                  </span>
                  <span
                    className={cn(
                      "tabular shrink-0 text-meta font-bold",
                      positive ? "text-status-working-text" : "text-status-maintenance-text"
                    )}
                  >
                    {positive ? "+" : "−"}
                    {formatMoneyShort(Math.abs(m.neta))}
                  </span>
                </div>
                <ProgressBar pct={barPct} tone={positive ? "in" : "loss"} />
                <div className="text-label text-text-3">
                  Facturó {formatMoneyShort(m.ingresos)} · Gastó {formatMoneyShort(m.egresos)}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
