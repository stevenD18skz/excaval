import type { ReactNode } from "react";
import { ChartCard } from "@/components/shared/charts/chart-card";
import { PairBars } from "@/components/shared/charts/bars";
import { ExcavalIcon, type IconName } from "@/components/icons/excaval-icon";
import { formatMoney, formatSigned } from "@/lib/excaval/money";
import { cn, plural } from "@/lib/utils";

interface Resta {
  icon: IconName;
  title: string;
  /** Qué se está midiendo, en una frase. */
  what: ReactNode;
  plus: { label: string; amount: number };
  minus: { label: string; amount: number };
  result: { good: string; bad: string };
  note?: ReactNode;
}

/** Una resta dibujada: lo que suma, lo que resta y lo que queda. */
function RestaCard({ icon, title, what, plus, minus, result, note }: Resta) {
  const total = plus.amount - minus.amount;
  return (
    <ChartCard
      title={
        <span className="flex items-center gap-3">
          <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-ink text-paper">
            <ExcavalIcon name={icon} />
          </span>
          {title}
        </span>
      }
    >
      <p className="mb-3 text-meta text-text-2">{what}</p>
      <PairBars
        items={[
          { label: plus.label, amount: plus.amount, value: formatMoney(plus.amount), tone: "in" },
          { label: `Menos lo que ${minus.label}`, amount: minus.amount, value: formatMoney(minus.amount), tone: "out" },
        ]}
      />
      <p className="mt-4 flex flex-wrap items-baseline justify-between gap-x-3 border-t-2 border-ink pt-3">
        <span className="text-body font-semibold text-ink">{total >= 0 ? result.good : result.bad}</span>
        <span className={cn("tabular font-heading text-title leading-none font-bold", total < 0 ? "text-status-maintenance-text" : "text-ink")}>{formatSigned(total)}</span>
      </p>
      {note ? <p className="mt-2 text-meta text-text-2">{note}</p> : null}
    </ChartCard>
  );
}

/**
 * Las dos cuentas del mes, una al lado de la otra (D-053): la plata que se
 * movió y el trabajo que se hizo. Pueden dar distinto y las dos son ciertas.
 */
export function TwoAccounts({ mes, entro, pagos, salio, facturado, porPagarNomina }: { mes: string; entro: number; pagos: number; salio: number; facturado: number; porPagarNomina: number }) {
  return (
    <section aria-label="Las dos cuentas del mes" className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <RestaCard
        icon="pagos"
        title="La plata que se movió"
        what="Lo que de verdad entró y salió, aunque sea de facturas de otros meses."
        plus={{ label: pagos > 0 ? `Entró en ${plural(pagos, "pago", "pagos")}` : "Entró", amount: entro }}
        minus={{ label: "salió", amount: salio }}
        result={{ good: "Quedó", bad: "Faltó" }}
        note={porPagarNomina > 0 ? `Todavía falta pagar ${formatMoney(porPagarNomina)} de esta quincena.` : undefined}
      />
      <RestaCard
        icon="factura"
        title="El trabajo del mes"
        what={`Lo que se facturó en ${mes}, aunque no lo hayan pagado, contra lo que se gastó.`}
        plus={{ label: "Se facturó", amount: facturado }}
        minus={{ label: "se gastó", amount: salio }}
        result={{ good: "Se facturó de más", bad: "Se gastó de más" }}
        note={facturado < salio ? "Este mes se facturó menos de lo que costó operar." : undefined}
      />
    </section>
  );
}
