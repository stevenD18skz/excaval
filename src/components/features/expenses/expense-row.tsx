"use client";

import { ImageOff } from "lucide-react";
import { ListRow } from "@/components/shared/list";
import { Plate } from "@/components/shared/plate";
import { StatusBadge } from "@/components/shared/status-badge";
import { CategoryIcon } from "@/components/shared/category-icon";
import { usePanel } from "@/components/features/anotar/panel-context";
import { formatShortDate } from "@/lib/excaval/dates";
import { formatMoney } from "@/lib/excaval/money";
import { EXPENSE_CAT_META, type Expense } from "@/lib/excaval/types";

/** Un gasto en la lista: qué fue, cuándo y cuánto. Solo avisa cuando le falta algo (D-010, D-014). */
export function ExpenseRow({ expense: e }: { expense: Expense }) {
  const { open } = usePanel();
  const cat = EXPENSE_CAT_META[e.cat].label;
  const sinSoporte = !e.photo && e.cat !== "SUELDO";
  const conPlaca = e.machine !== "—";
  // "Parqueadero · EX-01": la máquina va en su placa, no en el título.
  const titulo = conPlaca ? e.desc.replace(` · ${e.machine}`, "") || e.desc : e.desc;
  return (
    <ListRow
      onClick={() => open({ kind: "gasto-ver", expenseId: e.id })}
      leading={<CategoryIcon kind={e.cat} />}
      title={titulo}
      // No repite lo que el título ya dice.
      sub={[titulo.startsWith(cat) ? null : cat, formatShortDate(e.date)].filter(Boolean).join(", ")}
      note={
        conPlaca || sinSoporte || e.needsReview ? (
          <span className="mt-1 flex flex-wrap items-center gap-1.5">
            {conPlaca ? <Plate>{e.machine}</Plate> : null}
            {sinSoporte ? (
              <StatusBadge tone="maintenance" icon={ImageOff}>
                Sin foto
              </StatusBadge>
            ) : null}
            {e.needsReview ? <StatusBadge tone="available">Por revisar</StatusBadge> : null}
          </span>
        ) : undefined
      }
      amount={formatMoney(e.amount)}
    />
  );
}
