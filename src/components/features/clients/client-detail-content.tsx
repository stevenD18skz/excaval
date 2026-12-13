"use client";

import Link from "next/link";
import { ChevronRight, MessageCircle, Pencil, Phone } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import { useExcavalData } from "@/lib/excaval/data-context";
import { canWrite } from "@/lib/excaval/data";
import { clienteMessage, whatsappHref } from "@/lib/excaval/whatsapp";
import { usePanel } from "@/components/features/anotar/panel-context";
import type { Client, InvoiceView } from "@/lib/excaval/types";
import { initials } from "@/lib/excaval/format";
import { Money } from "@/components/shared/money";
import { SectionLabel } from "@/components/shared/section-label";
import {
  StatusBadge,
  invoiceStatusLabel,
  invoiceStatusTone,
} from "@/components/shared/status-badge";

interface ClientDetailContentProps {
  client: Client;
  invoices: InvoiceView[];
  /** "sm": ficha en Sheet móvil · "lg": panel fijo del maestro/detalle de escritorio. */
  size?: "sm" | "lg";
  className?: string;
}

/** Ficha de cliente: facturado/por cobrar, historial de servicios, llamar. */
export function ClientDetailContent({
  client,
  invoices,
  size = "sm",
  className,
}: ClientDetailContentProps) {
  const facturado = invoices.reduce((acc, i) => acc + i.amount, 0);
  const pendiente = invoices.reduce((acc, i) => acc + i.remaining, 0);
  const debe = pendiente > 0;
  const firstName = client.contact.split(" ")[0] || client.name;
  const me = useExcavalData((d) => d.me);
  const writer = canWrite(me.role);
  const { open } = usePanel();
  const pendientes = invoices.filter((i) => i.remaining > 0).length;
  const wa = whatsappHref(
    client.phone,
    clienteMessage({ contact: client.contact, me: me.name, client: client.name, total: pendiente, count: pendientes })
  );


  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "flex h-14 w-14 shrink-0 items-center justify-center bg-ink font-heading text-figure font-bold text-accent-500"
          )}
        >
          {initials(client.name)}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-heading text-figure font-bold text-ink">
            {client.name}
          </h2>
          <p className="text-meta text-text-3">
            {client.contact} · {client.phone}
            {size === "lg" ? ` · ${client.services} servicios contratados` : ""}
          </p>
        </div>
        {size === "lg" ? (
          <StatusBadge tone={debe ? "available" : "working"} className="shrink-0">
            {debe ? "Debe" : "Al día"}
          </StatusBadge>
        ) : null}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="border border-divider p-3">
          <span className="text-label font-semibold text-text-2">
            {size === "lg" ? "Facturado histórico" : "Facturado"}
          </span>
          <div className="tabular mt-1 font-heading text-figure font-bold text-ink">
            <Money value={facturado} />
          </div>
        </div>
        <div
          className={cn(
            "border border-ink p-3",
            debe ? "bg-accent-100" : "bg-surface"
          )}
        >
          <span
            className={cn(
              "text-label font-semibold",
              debe ? "text-accent-ink" : "text-text-2"
            )}
          >
            Me debe
          </span>
          <div className="tabular mt-1 font-heading text-figure font-bold text-ink">
            <Money value={pendiente} />
          </div>
        </div>
      </div>

      {size === "sm" ? (
        <StatusBadge tone={debe ? "available" : "working"} className="w-fit">
          {debe ? "Debe" : "Al día"}
        </StatusBadge>
      ) : null}

      <div>
        <SectionLabel>Historial de servicios</SectionLabel>
        <div className="mt-2 flex flex-col gap-2">
          {invoices.map((inv) => (
            <Link
              key={inv.id}
              href={`/cobros?factura=${inv.id}`}
              className="flex min-h-16 items-center gap-3 border border-divider p-3 hover:bg-surface"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-body font-semibold text-ink">{inv.concept}</span>
                <span className="mt-0.5 flex flex-wrap items-center gap-2 text-meta text-text-3">
                  {inv.dateLabel}
                  <StatusBadge tone={invoiceStatusTone(inv)}>{invoiceStatusLabel(inv)}</StatusBadge>
                </span>
              </span>
              <span className="tabular shrink-0 text-body font-semibold text-ink">
                <Money value={inv.amount} />
              </span>
              <ChevronRight aria-hidden className="h-5 w-5 shrink-0 text-text-3" strokeWidth={1.8} />
            </Link>
          ))}
        </div>
      </div>

      {writer && debe && wa ? (
        <a href={wa} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ size: "lg" }), "w-full")}>
          <MessageCircle aria-hidden strokeWidth={1.8} />
          Cobrar por WhatsApp
        </a>
      ) : null}
      {client.phone ? (
        <Button
          render={<a href={`tel:${client.phone.replace(/\s+/g, "")}`} />}
          nativeButton={false}
          size="lg"
          variant={writer && debe && wa ? "outline" : "default"}
          className="w-full"
        >
          <Phone aria-hidden strokeWidth={1.8} />
          Llamar a {firstName}
        </Button>
      ) : null}
      {writer ? (
        <Button type="button" variant="outline" className="w-full" onClick={() => open({ kind: "telefono", clientId: client.id })}>
          <Pencil aria-hidden strokeWidth={1.8} />
          {client.phone ? "Cambiar teléfono o contacto" : "Agregar teléfono para WhatsApp"}
        </Button>
      ) : null}
    </div>
  );
}
