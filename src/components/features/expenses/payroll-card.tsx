import type { PayrollStatus } from "@/lib/excaval/aggregates";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/excaval/money";
import { InitialsTile } from "@/components/shared/item-card";
import { keep } from "@/components/shared/list";
import { StatusBadge } from "@/components/shared/status-badge";

/** Un operario en la quincena: quién es, qué maneja, cuánto gana y si ya se le pagó. */
export function PayrollCard({ entry, onPay }: { entry: PayrollStatus; onPay?: () => void }) {
  return (
    <li className="flex flex-col gap-3 rounded-lg bg-paper p-4 shadow-card">
      <div className="flex items-start gap-3">
        <InitialsTile name={entry.name} />
        <div className="min-w-0 flex-1">
          <p className="text-body leading-snug font-semibold text-ink">{entry.name}</p>
          <p className="text-meta text-text-3">{keep(entry.role)}</p>
        </div>
        <StatusBadge tone={entry.paid ? "working" : "available"}>{entry.paid ? "Pagado" : "Falta pagar"}</StatusBadge>
      </div>
      <div className="mt-auto flex min-h-15 items-end justify-between gap-3 border-t border-divider pt-3">
        <div>
          <p className="text-label text-text-3">Sueldo de la quincena</p>
          <p className="tabular font-heading text-figure leading-tight font-bold text-ink">{formatMoney(entry.amount)}</p>
        </div>
        {!entry.paid && onPay ? (
          <Button type="button" variant="outline" onClick={onPay} aria-label={`Pagar a ${entry.name}`} className="min-w-28">
            Pagar
          </Button>
        ) : null}
      </div>
    </li>
  );
}
