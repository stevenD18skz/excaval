import { cn } from "@/lib/utils";
import type { PayrollStatus } from "@/lib/excaval/aggregates";
import { Button } from "@/components/ui/button";
import { initials } from "@/lib/excaval/format";
import { Money } from "@/components/shared/money";
import { StatusBadge } from "@/components/shared/status-badge";

interface PayrollRowProps {
  entry: PayrollStatus;
  /** Si se pasa, el operario pendiente muestra el botón "Pagar". */
  onPay?: (id: string) => void;
  size?: "sm" | "lg";
  className?: string;
}

/** Fila de operario: iniciales + nombre/rol + sueldo + estado de pago (o botón Pagar). */
export function PayrollRow({ entry, onPay, className }: PayrollRowProps) {
  return (
    <div className={cn("flex items-center gap-3 border border-divider p-3", className)}>
      <span
        aria-hidden
        className="flex h-11 w-11 shrink-0 items-center justify-center border border-ink bg-surface text-body font-semibold text-ink"
      >
        {initials(entry.name)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-body font-semibold text-ink">{entry.name}</span>
        <span className="block text-meta text-text-3">{entry.role}</span>
        <span className="tabular block text-body font-semibold text-ink">
          <Money value={entry.amount} />
        </span>
      </span>
      {!entry.paid && onPay ? (
        <Button type="button" className="shrink-0" onClick={() => onPay(entry.id)}>
          Pagar
        </Button>
      ) : (
        <StatusBadge tone={entry.paid ? "working" : "available"} className="shrink-0">
          {entry.paid ? "Pagado" : "Pendiente"}
        </StatusBadge>
      )}
    </div>
  );
}
