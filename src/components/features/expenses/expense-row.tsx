"use client";

import { ListRow } from "@/components/shared/list";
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
  return (
    <ListRow
      onClick={() => open({ kind: "gasto-ver", expenseId: e.id })}
      leading={<CategoryIcon kind={e.cat} />}
      title={e.desc}
      // No repite lo que el título ya dice ("Parqueadero · EX-01").
      sub={[e.desc.startsWith(cat) ? null : cat, formatShortDate(e.date), e.machine === "—" || e.desc.includes(e.machine) ? null : e.machine]
        .filter(Boolean)
        .join(" · ")}
      note={[sinSoporte ? "Sin foto del recibo" : null, e.needsReview ? "Por revisar" : null].filter(Boolean).join(" · ") || undefined}
      noteTone={sinSoporte ? "danger" : "warn"}
      amount={formatMoney(e.amount)}
    />
  );
}
