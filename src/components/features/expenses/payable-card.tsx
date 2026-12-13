"use client";

import { ClipboardCheck, Repeat } from "lucide-react";
import { cn } from "@/lib/utils";
import { CategoryIcon } from "@/components/shared/category-icon";
import { Money } from "@/components/shared/money";
import { StatusBadge, type StatusTone } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { useExcavalData } from "@/lib/excaval/data-context";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { addDays, dueLabel, today } from "@/lib/excaval/dates";
import { formatMoney } from "@/lib/excaval/money";
import { EXPENSE_CAT_META, FREQUENCY_LABEL, type Payable } from "@/lib/excaval/types";
import { usePanel } from "@/components/features/anotar/panel-context";
import { UploadSupportButton, ViewSupportButton } from "@/components/features/anotar/support-buttons";

function statusOf(p: Payable, hoy: string): { tone: StatusTone; label: string } {
  if (p.awaitingApproval) return { tone: "available", label: "Por aprobar" };
  if (p.dueOn < hoy) return { tone: "maintenance", label: "Vencido" };
  if (p.dueOn <= addDays(hoy, 7)) return { tone: "available", label: "Vence pronto" };
  return { tone: "off", label: "Por pagar" };
}

/** "Parqueadero · EX-01" sin repetir lo que el concepto ya dice. */
function detailLine(p: Payable): string {
  const label = EXPENSE_CAT_META[p.cat].label;
  const parts = [label];
  if (!p.concept.startsWith(label)) parts.push(p.concept);
  if (p.machineCode !== "—" && !p.concept.includes(p.machineCode)) parts.push(p.machineCode);
  else if (p.concept.startsWith(label) && p.concept !== label) parts.push(p.concept.slice(label.length).replace(/^ · /, ""));
  return parts.join(" · ");
}

/** Algo por pagar: a quién, qué, cuánto falta, cuándo vence y su acción (agy §5). */
export function PayableCard({ payable: p, className }: { payable: Payable; className?: string }) {
  const hoy = today();
  const role = useExcavalData((d) => d.me.role);
  const actions = useExcavalActions();
  const { open } = usePanel();
  const status = statusOf(p, hoy);
  const paidPct = p.paid > 0 ? Math.min(100, Math.round((p.paid / p.amount) * 100)) : 0;

  return (
    <div className={cn("flex flex-col gap-2 border border-divider p-3", className)}>
      <div className="flex items-start gap-3">
        <CategoryIcon kind={p.cat} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-body font-semibold text-ink">{p.partyName || p.concept}</span>
            <StatusBadge tone={status.tone} icon={p.awaitingApproval ? ClipboardCheck : undefined}>
              {status.label}
            </StatusBadge>
          </div>
          <p className="text-meta text-text-2">{detailLine(p)}</p>
          {p.frequency ? (
            <p className="flex items-center gap-1 text-meta text-text-2">
              <Repeat aria-hidden className="h-4 w-4" /> {FREQUENCY_LABEL[p.frequency]}
            </p>
          ) : null}
          {p.awaitingApproval ? (
            <p className="text-meta text-text-2">Anotado por {p.createdBy} · esperando aprobación de un socio</p>
          ) : p.approvedBy ? (
            <p className="text-meta text-text-2">Aprobado por {p.approvedBy}</p>
          ) : null}
        </div>
      </div>

      {paidPct > 0 ? (
        <div>
          <div className="flex items-center justify-between text-meta text-accent-ink">
            <span>
              Pagado {formatMoney(p.paid)} de {formatMoney(p.amount)}
            </span>
            <span>{paidPct}%</span>
          </div>
          <div className="mt-1 h-2 border border-ink bg-paper">
            <div className="h-full bg-ink" style={{ width: `${paidPct}%` }} />
          </div>
        </div>
      ) : null}

      <div className="flex items-end justify-between gap-3 border-t border-divider pt-2">
        <span className="flex flex-col">
          <span className="text-label text-text-3">Falta por pagar</span>
          <span className="tabular font-heading text-figure font-bold text-ink">
            <Money value={p.remaining} />
          </span>
        </span>
        <span
          className={cn(
            "pb-1 text-right text-meta",
            p.dueOn < hoy ? "font-semibold text-status-maintenance-text" : "text-text-2"
          )}
        >
          {dueLabel(p.dueOn, hoy)}
        </span>
      </div>

      {actions.canWrite ? (
        <div className="flex flex-col gap-2">
          {p.awaitingApproval && role === "owner" ? (
            <div className="flex flex-col-reverse gap-2 sm:grid sm:grid-cols-2">
              <Button type="button" variant="outline" onClick={() => open({ kind: "rechazar", payableId: p.id })}>
                Rechazar
              </Button>
              <Button type="button" onClick={() => actions.approve(p)}>
                Aprobar
              </Button>
            </div>
          ) : p.awaitingApproval ? (
            <p className="border border-status-available-border bg-status-available-bg px-3 py-2 text-meta text-ink">
              &quot;Ya pagué&quot; se habilita cuando un socio lo apruebe.
            </p>
          ) : (
            <Button type="button" onClick={() => open({ kind: "ya-pague", payableId: p.id })}>
              Ya pagué
            </Button>
          )}
          <div className="flex flex-wrap gap-2">
            {p.photo ? <ViewSupportButton obligationId={p.id} /> : <UploadSupportButton obligationId={p.id} label="Subir foto de la cuenta" />}
            {p.recurrenceId && role === "owner" && !p.awaitingApproval ? (
              <Button type="button" variant="ghost" onClick={() => actions.stopRecurrence(p.recurrenceId!, p.concept)}>
                No repetir más
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
