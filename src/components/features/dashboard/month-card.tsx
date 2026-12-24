import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { balanceLabel, type computeMonth } from "@/lib/excaval/aggregates";
import { capitalize, monthName } from "@/lib/excaval/dates";
import { formatMoney, formatSigned } from "@/lib/excaval/money";

/** Cómo va el mes: dos barras a la misma escala dicen más rápido que dos cifras si entró más de lo que salió. */
export function MonthCard({ mes }: { mes: ReturnType<typeof computeMonth> }) {
  const max = Math.max(mes.entro, mes.salio, 1);
  const nombre = monthName(mes.key);

  return (
    <Link href="/resumen" className="block rounded-lg bg-ink p-4 text-paper transition-colors duration-150 hover:bg-ink-dim active:bg-ink-dim">
      <span className="flex items-center justify-between gap-2">
        <span className="text-section font-bold">{capitalize(nombre)}</span>
        <span className="flex items-center gap-0.5 text-meta font-semibold text-accent-500">
          Ver resumen <ChevronRight aria-hidden className="h-5 w-5" />
        </span>
      </span>
      <span className="mt-2 block text-meta text-text-on-dark">{balanceLabel(mes)}</span>
      <span className="tabular block text-title font-extrabold tracking-[-.01em]">
        {formatSigned(mes.balance)}
      </span>
      <span className="mt-3 flex flex-col gap-2.5">
        <Bar label="Entró" amount={mes.entro} pct={(mes.entro / max) * 100} fill="bg-accent-500" />
        <Bar label="Salió" amount={mes.salio} pct={(mes.salio / max) * 100} fill="bg-paper" />
      </span>
      <span className="mt-3 block text-meta text-text-on-dark">Diferencia del mes, no es el saldo del banco.</span>
    </Link>
  );
}

function Bar({ label, amount, pct, fill }: { label: string; amount: number; pct: number; fill: string }) {
  return (
    <span className="block">
      <span className="flex items-baseline justify-between gap-3 text-body font-semibold">
        <span>{label}</span>
        <span className="tabular">{formatMoney(amount)}</span>
      </span>
      <span aria-hidden className="mt-1 block h-2.5 overflow-hidden rounded-sm bg-ink-line">
        <span className={`block h-full rounded-sm ${fill}`} style={{ width: `${pct}%` }} />
      </span>
    </span>
  );
}
