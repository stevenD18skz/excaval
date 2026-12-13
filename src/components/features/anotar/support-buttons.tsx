"use client";

import { useState } from "react";
import { Camera, Eye, Loader2, MessageCircle, Phone } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants, Button } from "@/components/ui/button";
import { showErrorToast } from "@/components/layout/action-toast";
import { useExcavalData } from "@/lib/excaval/data-context";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { uploadSupport } from "@/lib/excaval/upload";
import { supportUrl } from "@/lib/excaval/actions";
import { cobroMessage, whatsappHref } from "@/lib/excaval/whatsapp";
import type { InvoiceView } from "@/lib/excaval/types";
import { usePanel } from "./panel-context";

/** "Subir foto": abre la cámara directo y cuelga el soporte de la cuenta (D-010). */
export function UploadSupportButton({
  obligationId,
  label = "Subir foto",
  className,
}: {
  obligationId: string;
  label?: string;
  className?: string;
}) {
  const me = useExcavalData((d) => d.me);
  const actions = useExcavalActions();
  const [busy, setBusy] = useState(false);
  if (!actions.canWrite) return null;

  async function handle(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    try {
      const uploaded = await uploadSupport(file, me.orgId);
      actions.attachSupport(obligationId, uploaded);
    } catch (err) {
      showErrorToast(`foto-${Date.now()}`, err instanceof Error ? err.message : "No se pudo subir la foto.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <label
      className={cn(
        buttonVariants({ variant: "outline" }),
        busy ? "pointer-events-none opacity-60" : "cursor-pointer",
        className
      )}
    >
      {busy ? <Loader2 aria-hidden className="animate-spin" /> : <Camera aria-hidden />}
      {busy ? "Subiendo…" : label}
      <input
        type="file"
        accept="image/*,application/pdf"
        capture="environment"
        className="sr-only"
        disabled={busy}
        onChange={(e) => {
          void handle(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </label>
  );
}

/** "Ver soporte": abre la foto o el PDF con un enlace temporal (el bucket es privado). */
export function ViewSupportButton({ obligationId, className }: { obligationId: string; className?: string }) {
  const attachment = useExcavalData((d) => {
    const own = d.attachments.filter((a) => a.obligationId === obligationId);
    return own[own.length - 1];
  });
  const [busy, setBusy] = useState(false);
  if (!attachment) return null;

  async function open() {
    // Se abre la pestaña antes de esperar: si no, el navegador la bloquea.
    const tab = window.open("", "_blank");
    setBusy(true);
    const res = await supportUrl(attachment!.id).catch(() => null);
    setBusy(false);
    if (res?.ok && tab) {
      tab.location.href = res.data.url;
    } else {
      tab?.close();
      showErrorToast(`soporte-${Date.now()}`, res && !res.ok ? res.error : "No se pudo abrir el soporte.");
    }
  }

  return (
    <Button type="button" variant="outline" className={className} disabled={busy} onClick={() => void open()}>
      {busy ? <Loader2 aria-hidden className="animate-spin" /> : <Eye aria-hidden />}
      Ver soporte
    </Button>
  );
}

/** "Cobrar por WhatsApp" con el mensaje escrito (D-006). Sin teléfono, pide agregarlo. */
export function WhatsAppButton({ invoice, className }: { invoice: InvoiceView; className?: string }) {
  const client = useExcavalData((d) => d.clients.find((c) => c.id === invoice.clientId));
  const me = useExcavalData((d) => d.me);
  const { open } = usePanel();
  if (me.role === "accountant" || !client) return null;

  const href = whatsappHref(
    client.phone,
    cobroMessage({
      contact: client.contact,
      me: me.name,
      remaining: invoice.remaining,
      concept: invoice.concept,
      reference: invoice.reference,
      dueOn: invoice.dueOn,
      overdue: invoice.overdue,
    })
  );

  if (!href) {
    return (
      <Button
        type="button"
        variant="outline"
        className={className}
        onClick={() => open({ kind: "telefono", clientId: client.id })}
      >
        <Phone aria-hidden /> Agregar teléfono para WhatsApp
      </Button>
    );
  }
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: "outline" }), className)}>
      <MessageCircle aria-hidden /> Cobrar por WhatsApp
    </a>
  );
}
