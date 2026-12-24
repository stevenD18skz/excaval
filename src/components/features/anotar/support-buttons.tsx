"use client";

import { useState } from "react";
import { Camera, Check, Eye, Loader2, MessageCircle, Phone } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants, Button } from "@/components/ui/button";
import { showActionToast, showErrorToast } from "@/components/layout/action-toast";
import { useExcavalData } from "@/lib/excaval/data-context";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { uploadSupport } from "@/lib/excaval/upload";
import { logCollectionAttempt, supportUrl } from "@/lib/excaval/actions";
import { cobroMessage, contactLabel, whatsappHref } from "@/lib/excaval/whatsapp";
import { today } from "@/lib/excaval/dates";
import type { InvoiceView } from "@/lib/excaval/types";
import { usePanel } from "./panel-context";

let toastSeq = 0;
const nextToastId = () => `soporte-${++toastSeq}`;

/** "Subir foto": abre la cámara directo y cuelga el soporte de la cuenta (D-010). */
export function UploadSupportButton({
  obligationId,
  label = "Subir foto",
  variant = "outline",
  className,
}: {
  obligationId: string;
  label?: string;
  /** `secondary` cuando no es la acción principal de la tarjeta. */
  variant?: "outline" | "secondary";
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
      showErrorToast(nextToastId(), err instanceof Error ? err.message : "No se pudo subir la foto.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <label
      className={cn(
        buttonVariants({ variant }),
        busy ? "pointer-events-none opacity-60" : "cursor-pointer",
        "focus-ring-within",
        className
      )}
    >
      {busy ? <Loader2 aria-hidden className="animate-spin" /> : <Camera aria-hidden />}
      {busy ? "Subiendo…" : label}
      <input
        type="file"
        accept="image/*,application/pdf"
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

/**
 * "Ver soporte": abre la foto o el PDF con un enlace temporal (el bucket es
 * privado). Si la cuenta tiene varios, un botón por cada uno.
 */
export function ViewSupportButton({
  obligationId,
  variant = "outline",
  className,
}: {
  obligationId: string;
  variant?: "outline" | "secondary";
  className?: string;
}) {
  const attachments = useExcavalData((d) => d.attachments.filter((a) => a.obligationId === obligationId));
  const [busy, setBusy] = useState<string | null>(null);
  if (attachments.length === 0) return null;

  async function open(id: string) {
    // Se abre la pestaña antes de esperar: si no, el navegador la bloquea.
    const tab = window.open("", "_blank");
    setBusy(id);
    const res = await supportUrl(id).catch(() => null);
    setBusy(null);
    if (res?.ok) {
      if (tab) tab.location.href = res.data.url;
      // Sin pestañas (algunas apps de Android): se abre aquí mismo.
      else window.location.assign(res.data.url);
    } else {
      tab?.close();
      showErrorToast(nextToastId(), res && !res.ok ? res.error : "No se pudo abrir la foto.");
    }
  }

  return (
    <>
      {attachments.map((a, i) => (
        <Button
          key={a.id}
          type="button"
          variant={variant}
          className={className}
          disabled={busy !== null}
          onClick={() => void open(a.id)}
        >
          {busy === a.id ? <Loader2 aria-hidden className="animate-spin" /> : <Eye aria-hidden />}
          {attachments.length > 1 ? `Ver foto ${i + 1}` : "Ver foto"}
        </Button>
      ))}
    </>
  );
}

/** "Cobrar por WhatsApp" con el mensaje escrito (D-006). Queda registrado (D-015). Sin teléfono, pide agregarlo. */
export function WhatsAppButton({
  invoice,
  className,
  primary = false,
  compact = false,
}: {
  invoice: InvoiceView;
  className?: string;
  /** Solo en la factura más atrasada: es LA acción del día. */
  primary?: boolean;
  /** Dentro de una tarjeta: solo "Cobrar", con el nombre completo para lectores de pantalla. */
  compact?: boolean;
}) {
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
        <Phone aria-hidden /> {compact ? "Agregar teléfono" : "Agregar teléfono para WhatsApp"}
      </Button>
    );
  }
  const already = contactLabel(invoice.contacts, today())?.today ?? false;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => {
        showActionToast(`Abriendo WhatsApp con ${client.name}.`);
        // Se registra en paralelo: no frena la apertura de WhatsApp.
        void logCollectionAttempt(invoice.id).catch(() => null);
      }}
      className={cn(buttonVariants({ variant: primary ? "default" : "outline" }), className)}
      aria-label={compact ? `${already ? "Escribir otra vez" : "Cobrar"} por WhatsApp a ${client.name}` : undefined}
    >
      <MessageCircle aria-hidden />{" "}
      {compact ? (already ? "Escribir otra vez" : "Cobrar") : already ? "Escribir otra vez por WhatsApp" : "Cobrar por WhatsApp"}
    </a>
  );
}

/** Línea "Le escribiste hace 2 días" (o "Aún no se le ha escrito" si está vencida). */
export function ContactLine({ invoice }: { invoice: InvoiceView }) {
  const label = contactLabel(invoice.contacts, today());
  if (!label && !invoice.overdue) return null;
  return (
    <p
      className={cn(
        "flex items-center gap-1.5 text-meta",
        label?.today ? "font-semibold text-status-working-text" : "text-text-2"
      )}
    >
      {label?.today ? <Check aria-hidden className="h-4 w-4 shrink-0" /> : <MessageCircle aria-hidden className="h-4 w-4 shrink-0" />}
      {label ? label.text : "Todavía no le has escrito"}
    </p>
  );
}
