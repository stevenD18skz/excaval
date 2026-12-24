"use client";

import type { PayrollStatus } from "@/lib/excaval/aggregates";
import { MachineGlyph, machineShape } from "@/components/icons/excaval-icon";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/excaval/money";
import { formatShortDate } from "@/lib/excaval/dates";
import { InitialsTile } from "@/components/shared/item-card";
import { keep } from "@/components/shared/list";
import { Plate } from "@/components/shared/plate";
import { StatusBadge } from "@/components/shared/status-badge";
import { useExcavalData } from "@/lib/excaval/data-context";

/** Un operario en la quincena: quién es, qué máquina maneja, cuánto gana y si ya se le pagó. */
export function PayrollCard({ entry, onPay }: { entry: PayrollStatus; onPay?: () => void }) {
  // El cargo trae la placa escrita ("Operario excavadora EX-01"): se muestra como placa.
  const machine = useExcavalData((d) => d.machines.find((m) => entry.role.includes(m.code)));
  const paidOn = useExcavalData((d) => d.expenses.find((e) => e.id === entry.expenseId)?.date);
  return (
    <li className="flex flex-col gap-3 rounded-lg bg-paper p-4 shadow-card">
      <div className="flex items-start gap-3">
        <InitialsTile name={entry.name} size="lg" />
        <div className="min-w-0 flex-1">
          <p className="text-body leading-snug font-semibold text-ink">{entry.name}</p>
          <p className="text-meta text-text-3">{keep(machine ? entry.role.replace(machine.code, "").trim() : entry.role)}</p>
        </div>
        {machine ? (
          <span className="flex shrink-0 flex-col items-center gap-1">
            <MachineGlyph shape={machineShape(machine)} />
            <Plate>{machine.code}</Plate>
          </span>
        ) : null}
      </div>
      <div className="mt-auto flex min-h-15 flex-wrap items-end justify-between gap-3 border-t border-divider pt-3">
        <div>
          <p className="text-label text-text-3">Sueldo de la quincena</p>
          <p className="tabular font-heading text-figure leading-tight font-bold text-ink">{formatMoney(entry.amount)}</p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge tone={entry.paid ? "working" : "available"}>{entry.paid ? `Pagado${paidOn ? ` el ${formatShortDate(paidOn)}` : ""}` : "Falta pagar"}</StatusBadge>
          {!entry.paid && onPay ? (
            <Button type="button" variant="outline" onClick={onPay} aria-label={`Pagar a ${entry.name}`} className="min-w-24">
              Pagar
            </Button>
          ) : null}
        </div>
      </div>
    </li>
  );
}
