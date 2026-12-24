import type { PayrollStatus } from "@/lib/excaval/aggregates";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/excaval/money";
import { InitialsTile } from "@/components/shared/item-card";
import { StatusBadge } from "@/components/shared/status-badge";

/** Un operario en la quincena: a quién, cuánto y si ya se le pagó. */
export function PayrollRow({ entry, onPay }: { entry: PayrollStatus; onPay?: () => void }) {
  return (
    <li className="flex min-h-16 items-center gap-3 px-4 py-3">
      <InitialsTile name={entry.name} />
      <span className="min-w-0 flex-1">
        <span className="block text-body leading-snug font-semibold text-ink">{entry.name}</span>
        <span className="tabular block text-meta text-text-3">{formatMoney(entry.amount)}</span>
      </span>
      {entry.paid ? (
        <StatusBadge tone="working">Pagado</StatusBadge>
      ) : onPay ? (
        <Button type="button" variant="outline" onClick={onPay} aria-label={`Pagar a ${entry.name}`}>
          Pagar
        </Button>
      ) : (
        <StatusBadge tone="available">Falta pagar</StatusBadge>
      )}
    </li>
  );
}
