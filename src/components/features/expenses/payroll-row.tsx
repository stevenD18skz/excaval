import type { PayrollStatus } from "@/lib/excaval/aggregates";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/excaval/money";
import { StatusBadge } from "@/components/shared/status-badge";

/** Un operario en la quincena: a quién, cuánto y si ya se le pagó. */
export function PayrollRow({ entry, onPay }: { entry: PayrollStatus; onPay?: () => void }) {
  return (
    <li className="flex min-h-16 items-center gap-3 px-4 py-3">
      <span className="min-w-0 flex-1">
        <span className="block text-body leading-snug font-bold text-ink">{entry.name}</span>
        <span className="block text-meta text-text-2">{entry.role}</span>
        <span className="tabular mt-0.5 block text-body font-bold text-ink">{formatMoney(entry.amount)}</span>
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
