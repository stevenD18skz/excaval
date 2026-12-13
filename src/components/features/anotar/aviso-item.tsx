"use client";

import { AlertTriangle, CircleCheck, ClipboardCheck, Clock3, ImageOff, XCircle, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { MachineFileButton } from "@/components/features/machines/machine-extras";
import { StatusBadge } from "@/components/shared/status-badge";
import type { Aviso } from "@/lib/excaval/avisos";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { formatMoney } from "@/lib/excaval/money";
import { usePanel } from "./panel-context";
import { ContactLine, UploadSupportButton, ViewSupportButton, WhatsAppButton } from "./support-buttons";

const TONE: Record<Aviso["tone"], string> = {
  danger: "text-status-maintenance-text",
  warn: "text-status-available-text",
  info: "text-text-2",
};

const ICONS: Record<"soporte" | "espera" | "rechazo" | "danger" | "warn" | "info", LucideIcon> = {
  soporte: ImageOff,
  espera: ClipboardCheck,
  rechazo: XCircle,
  danger: AlertTriangle,
  warn: Clock3,
  info: Clock3,
};

function iconKey(a: Aviso): keyof typeof ICONS {
  if (a.kind === "soporte") return "soporte";
  if (a.kind === "aprobar" || a.kind === "revisar") return "espera";
  if (a.kind === "rechazo") return "rechazo";
  return a.tone === "danger" ? "danger" : a.tone === "info" ? "info" : "warn";
}

/** Una línea de "Para atender" o de la campana, con su acción directa (agy §2). */
export function AvisoItem({ aviso }: { aviso: Aviso }) {
  const Icon = ICONS[iconKey(aviso)];
  return (
    <li className="flex flex-col gap-2 border border-border-control p-3">
      <p className={cn("flex items-center gap-1.5 text-meta font-semibold", TONE[aviso.tone])}>
        <Icon aria-hidden className="h-4 w-4 shrink-0" strokeWidth={2.2} />
        {aviso.status}
      </p>
      <div>
        <p className="text-body font-semibold text-ink">{aviso.title}</p>
        <p className="text-meta text-text-2">{aviso.detail}</p>
        {aviso.kind === "cobro" ? <ContactLine invoice={aviso.invoice!} compact /> : null}
      </div>
      <AvisoActions aviso={aviso} />
    </li>
  );
}

function AvisoActions({ aviso }: { aviso: Aviso }) {
  const { open } = usePanel();
  const actions = useExcavalActions();
  if (!actions.canWrite) return null;

  switch (aviso.kind) {
    case "cobro":
      return (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <WhatsAppButton invoice={aviso.invoice!} />
          <Button type="button" onClick={() => open({ kind: "me-pagaron", invoiceId: aviso.invoice!.id })}>
            Me pagaron
          </Button>
        </div>
      );
    case "pago":
      return aviso.payable!.awaitingApproval ? (
        <p className="text-meta text-text-2">Se habilita cuando un socio lo apruebe.</p>
      ) : (
        <Button type="button" onClick={() => open({ kind: "ya-pague", payableId: aviso.payable!.id })}>
          <CircleCheck aria-hidden /> Ya pagué
        </Button>
      );
    case "aprobar":
      return (
        <div className="flex flex-col gap-2">
          {aviso.payable!.photo ? <ViewSupportButton obligationId={aviso.payable!.id} /> : null}
          <div className="flex flex-col-reverse gap-2 sm:grid sm:grid-cols-2">
            <Button type="button" variant="outline" onClick={() => open({ kind: "rechazar", payableId: aviso.payable!.id })}>
              Rechazar
            </Button>
            <Button type="button" onClick={() => actions.approve(aviso.payable!)}>
              Aprobar ({formatMoney(aviso.amount)})
            </Button>
          </div>
        </div>
      );
    case "revisar":
      return (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {aviso.review!.photo ? (
            <ViewSupportButton obligationId={aviso.review!.obligationId} />
          ) : (
            <StatusBadge tone="maintenance" className="self-center">
              Sin soporte
            </StatusBadge>
          )}
          <Button type="button" onClick={() => actions.review(aviso.review!)}>
            Marcar revisado
          </Button>
        </div>
      );
    case "soporte":
      return <UploadSupportButton obligationId={aviso.expense!.obligationId} />;
    case "documento":
      return (
        <Link
          href={`/maquinas?maquina=${aviso.document!.machineCode}&mtab=documentos`}
          className={cn(buttonVariants({ variant: aviso.tone === "danger" ? "default" : "outline" }))}
        >
          {aviso.tone === "danger" ? "Renovar ahora" : "Ver y renovar"}
        </Link>
      );
    case "novedad":
      return (
        <div className="flex flex-wrap gap-2">
          {aviso.incident!.hasPhoto ? <MachineFileButton kind="novedad" id={aviso.incident!.id} /> : null}
          <Link href={`/maquinas?mantenimiento=${aviso.incident!.machineCode}`} className={cn(buttonVariants({ variant: "outline" }))}>
            Enviar a taller
          </Link>
          <Button type="button" onClick={() => open({ kind: "atender", incidentId: aviso.incident!.id })}>
            Marcar atendida
          </Button>
        </div>
      );
    case "rechazo": {
      const r = aviso.rejection!;
      return (
        <div className="flex flex-col gap-2">
          <p className="border-l-4 border-status-maintenance bg-status-maintenance-bg px-3 py-2 text-meta text-ink">
            Motivo ({r.rejectedBy}): {r.reason}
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
