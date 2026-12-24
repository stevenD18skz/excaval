"use client";

import { Camera, Check, ImageOff, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CategoryIcon } from "@/components/shared/category-icon";
import { Chip, ItemCard } from "@/components/shared/item-card";
import { Plate } from "@/components/shared/plate";
import { StatusBadge } from "@/components/shared/status-badge";
import { usePanel } from "@/components/features/anotar/panel-context";
import { UploadSupportButton, ViewSupportButton } from "@/components/features/anotar/support-buttons";
import { formatShortDate } from "@/lib/excaval/dates";
import { useExcavalData } from "@/lib/excaval/data-context";
import { formatMoney } from "@/lib/excaval/money";
import { EXPENSE_CAT_META, type Expense } from "@/lib/excaval/types";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";

/** Un gasto ya hecho, completo: qué fue, cuándo, en qué máquina, quién lo anotó, su foto y la revisión del socio. */
export function ExpenseCard({ expense: e }: { expense: Expense }) {
  const { open } = usePanel();
  const actions = useExcavalActions();
  const role = useExcavalData((d) => d.me.role);
  const review = useExcavalData((d) => d.reviews.find((r) => r.settlementId === e.id));
  const cat = EXPENSE_CAT_META[e.cat].label;
  const sinSoporte = !e.photo && e.cat !== "SUELDO";
  const conPlaca = e.machine !== "—";
  // "Parqueadero · EX-01": la máquina va en su placa, no en el título.
  const titulo = conPlaca ? e.desc.replace(` · ${e.machine}`, "") || e.desc : e.desc;

  return (
    <ItemCard
      leading={<CategoryIcon kind={e.cat} />}
      title={titulo}
      // No repite lo que el título ya dice.
      sub={[titulo.startsWith(cat) ? null : cat, e.partyName && e.partyName !== titulo ? e.partyName : null, formatShortDate(e.date)].filter(Boolean).join(" · ")}
      amount={formatMoney(e.amount)}
      amountLabel="se pagó"
      chips={
        <>
          {conPlaca ? <Plate>{e.machine}</Plate> : null}
          {sinSoporte ? (
            <StatusBadge tone="maintenance" icon={ImageOff}>
              Sin foto
            </StatusBadge>
          ) : e.photo ? (
            <StatusBadge tone="working" icon={Camera}>
              Con foto
            </StatusBadge>
          ) : null}
          {e.needsReview ? <StatusBadge tone="available">Por revisar</StatusBadge> : null}
          {e.recordedBy ? <Chip icon={<UserRound aria-hidden />}>{e.recordedBy}</Chip> : null}
        </>
      }
      actions={
        <>
          {role === "owner" && review ? (
            <Button type="button" onClick={() => actions.review(review)} aria-label={`Marcar revisado ${titulo}`}>
              <Check aria-hidden /> Marcar revisado
            </Button>
          ) : null}
          {e.photo ? <ViewSupportButton obligationId={e.obligationId} variant="secondary" /> : sinSoporte ? <UploadSupportButton obligationId={e.obligationId} /> : null}
        </>
      }
      detail={{ label: "Ver detalle", name: `${titulo}, ${formatMoney(e.amount)}`, onClick: () => open({ kind: "gasto-ver", expenseId: e.id }) }}
    />
  );
}
