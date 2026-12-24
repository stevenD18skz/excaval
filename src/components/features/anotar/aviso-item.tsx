"use client";

import { createElement } from "react";
import { AlertTriangle, ClipboardCheck, Clock3, ImageOff, Wrench, XCircle, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ListRow, type NoteTone } from "@/components/shared/list";
import { MachineFileButton } from "@/components/features/machines/machine-extras";
import type { Aviso } from "@/lib/excaval/avisos";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { formatMoney } from "@/lib/excaval/money";
import { usePanel, type Panel } from "./panel-context";
import { ContactLine, UploadSupportButton, ViewSupportButton, WhatsAppButton } from "./support-buttons";
import { useConfirmPayments } from "./use-confirm";

const NOTE: Record<Aviso["tone"], NoteTone> = { danger: "danger", warn: "warn", info: "plain" };

const ICON_BOX: Record<Aviso["tone"], string> = {
  danger: "bg-status-maintenance-bg text-status-maintenance-text",
  warn: "bg-status-available-bg text-status-available-text",
  info: "bg-surface text-ink",
};

function iconFor(a: Aviso): LucideIcon {
  if (a.kind === "soporte") return ImageOff;
  if (a.kind === "aprobar" || a.kind === "revisar") return ClipboardCheck;
  if (a.kind === "rechazo") return XCircle;
  if (a.kind === "novedad") return Wrench;
  return a.tone === "danger" ? AlertTriangle : Clock3;
}

/** A dónde lleva tocar el aviso. Los que se resuelven ahí mismo no llevan a ninguna parte. */
function target(a: Aviso): { href?: string; panel?: Panel } {
  if (a.kind === "cobro") return { href: `/cobros?factura=${a.invoice!.id}` };
  if (a.kind === "pago" || a.kind === "aprobar") return { panel: { kind: "cuenta", payableId: a.payable!.id } };
  if (a.kind === "documento") return { href: `/maquinas?maquina=${a.document!.machineCode}&mtab=documentos` };
  return {};
}

/**
 * Un pendiente, igual en Inicio y en la campana. La fila abre el detalle;
 * `showAction` deja además a la vista la acción que lo resuelve; `card` lo
 * muestra como tarjeta suelta, para un `CardGroup`.
 */
export function AvisoItem({ aviso, showAction = false, card = false }: { aviso: Aviso; showAction?: boolean; card?: boolean }) {
  const { open } = usePanel();
  const { canWrite } = useExcavalActions();
  const { href, panel } = target(aviso);
  const inPlace = !href && !panel;
  const conAccion = aviso.kind !== "documento" && !(aviso.kind === "pago" && aviso.payable!.awaitingApproval);

  return (
    <ListRow
      href={href}
      onClick={panel ? () => open(panel) : undefined}
      leading={
        <span aria-hidden className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-md", ICON_BOX[aviso.tone])}>
          {createElement(iconFor(aviso), { className: "h-5 w-5", strokeWidth: 2 })}
        </span>
      }
      title={aviso.title}
      note={aviso.status}
      noteTone={NOTE[aviso.tone]}
      sub={aviso.kind === "novedad" ? aviso.detail : aviso.detail ? <span className="line-clamp-1">{aviso.detail}</span> : undefined}
      amount={aviso.amount > 0 ? formatMoney(aviso.amount) : undefined}
      subFull={aviso.kind === "novedad"}
      itemClassName={card ? "flex flex-col justify-between rounded-lg bg-paper shadow-card" : undefined}
      action={canWrite && conAccion && (showAction || inPlace) ? <AvisoAction aviso={aviso} /> : undefined}
    />
  );
}

function AvisoAction({ aviso }: { aviso: Aviso }) {
  const { open } = usePanel();
  const actions = useExcavalActions();
  const confirm = useConfirmPayments();

  switch (aviso.kind) {
    case "cobro":
      return (
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-2 gap-2">
            <WhatsAppButton invoice={aviso.invoice!} primary compact />
            <Button type="button" variant="outline" onClick={() => open({ kind: "me-pagaron", invoiceId: aviso.invoice!.id })}>
              Me pagaron
            </Button>
          </div>
          <ContactLine invoice={aviso.invoice!} />
        </div>
      );
    case "pago":
      return aviso.payable!.awaitingApproval ? null : (
        <Button type="button" className="w-full" onClick={() => open({ kind: "ya-pague", payableId: aviso.payable!.id })}>
          Ya pagué
        </Button>
      );
    case "aprobar":
      return (
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" onClick={() => confirm.approve(aviso.payable!)}>
            Aprobar {formatMoney(aviso.amount)}
          </Button>
          <Button type="button" variant="outline" onClick={() => open({ kind: "rechazar", payableId: aviso.payable!.id })}>
            No aprobar
          </Button>
        </div>
      );
    case "revisar":
      return (
        <div className="flex flex-wrap gap-2">
          <Button type="button" className="flex-1" onClick={() => actions.review(aviso.review!)}>
            Marcar revisado
          </Button>
          {aviso.review!.photo ? <ViewSupportButton obligationId={aviso.review!.obligationId} /> : null}
        </div>
      );
    case "soporte":
      return <UploadSupportButton obligationId={aviso.expense!.obligationId} label="Subir foto del recibo" className="w-full" />;
    case "documento":
      return null;
    case "novedad":
      return (
        <div className="flex flex-wrap gap-2">
          <Button type="button" className="flex-1" onClick={() => open({ kind: "atender", incidentId: aviso.incident!.id })}>
            Marcar atendida
          </Button>
          <Button type="button" variant="outline" className="flex-1" onClick={() => open({ kind: "taller", code: aviso.incident!.machineCode })}>
            Enviar a taller
          </Button>
          {aviso.incident!.hasPhoto ? <MachineFileButton kind="novedad" id={aviso.incident!.id} /> : null}
        </div>
      );
    case "rechazo": {
      const r = aviso.rejection!;
      return (
        <div className="flex flex-col gap-2">
          <p className="rounded-md bg-status-maintenance-bg px-3 py-2 text-body text-ink">
            <strong className="font-semibold">{r.rejectedBy}:</strong> {r.reason}
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              open({
                kind: "por-pagar",
                prefill: {
                  cat: r.cat,
                  concept: r.concept,
                  amount: r.amount,
                  partyId: r.partyId,
                  partyName: r.partyName,
                  machine: r.machineCode,
                  dueOn: r.dueOn,
                  frequency: r.frequency,
                },
              })
            }
          >
            Corregir y volver a enviar
          </Button>
        </div>
      );
    }
  }
}
