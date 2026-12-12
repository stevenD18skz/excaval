import { cn } from "@/lib/utils";
import type { MonthSummary } from "@/lib/excaval/aggregates";
import { SectionLabel } from "@/components/shared/section-label";
import { formatMoney } from "@/lib/excaval/money";

interface BalanceChartProps {
  months: MonthSummary[];
  height?: number;
  gap?: number;
  showNetDelta?: boolean;
  className?: string;
}

/**
 * Lo que entró (amarillo) y lo que salió (negro) en los últimos meses, con
 * movimientos reales. Un mes sin movimientos anotados se muestra vacío, nunca
 * con cifras inventadas.
 */
export function BalanceChart({
  months,
  height = 126,
  gap = 9,
  showNetDelta = false,
  className,
}: BalanceChartProps) {
  const scale = Math.max(1, ...months.flatMap((m) => [m.entro, m.salio])) * 1.06;
  const currentMonth = months[months.length - 1]?.key;

  return (
    <div className={className}>
      <SectionLabel>Entró y salió · últimos {months.length} meses</SectionLabel>

      <div aria-hidden className="mt-3 flex items-center gap-4 text-meta text-text-2">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-3.5 w-4 border border-ink bg-accent-500" />
          Entró
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-3.5 w-4 border border-ink bg-ink" />
          Salió
        </span>
      </div>

      {/* Lo mismo en texto, para lectores de pantalla. */}
      <ul className="sr-only">
        {months.map((m) => (
          <li key={m.key}>
            {m.label}: entró {formatMoney(m.entro)}, salió {formatMoney(m.salio)}
          </li>
        ))}
      </ul>

      <div aria-hidden className="mt-3 flex items-end" style={{ height, gap }}>
        {months.map((m) => {
          const ingresosH = (m.entro / scale) * 100;
          const egresosH = (m.salio / scale) * 100;
          const isCurrent = m.key === currentMonth;
          const neta = Math.round((m.entro - m.salio) / 1e6);
          const empty = m.entro === 0 && m.salio === 0;

          return (
            <div key={m.key} className="flex h-full flex-1 flex-col items-center">
              <div className="flex w-full flex-1 items-end justify-center gap-[3px]">
                <div
                  className="w-full border border-b-0 border-ink bg-accent-500"
                  style={{ height: `${ingresosH}%` }}
                  aria-hidden
                />
                <div
                  className="w-full border border-b-0 border-ink bg-ink"
                  style={{ height: `${egresosH}%` }}
                  aria-hidden
                />
              </div>
              <div className="h-px w-full bg-ink" aria-hidden />
              <div
                className={cn(
                  "mt-1.5 text-label",
                  isCurrent ? "font-bold text-ink" : "text-text-3"
                )}
              >
                {m.label}
              </div>
              {showNetDelta ? (
                <div className="text-label text-text-3">
                  {empty ? "sin datos" : `${neta >= 0 ? "+" : "−"}${Math.abs(neta)} M`}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
