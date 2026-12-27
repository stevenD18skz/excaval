"use client";

import Link from "@/components/shared/enlace";
import { ChevronRight, Phone } from "lucide-react";
import { WhatsAppButton } from "@/components/features/anotar/support-buttons";
import { InitialsTile } from "@/components/shared/item-card";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/excaval/money";
import type { Client, InvoiceView } from "@/lib/excaval/types";
import { useClientBalances } from "@/lib/excaval/use-views";
import { plural } from "@/lib/utils";

/** Quién paga: con quién se habla, los dos caminos para buscarlo y todo lo que debe. */
export function ContactCard({ client, invoice, canCollect }: { client: Client; invoice: InvoiceView; canCollect: boolean }) {
  const balance = useClientBalances().find((b) => b.client.id === client.id);
  return (
    <section aria-label="Contacto" className="rounded-lg bg-paper shadow-card">
      <div className="flex items-center gap-3 p-4 pb-3">
        <InitialsTile name={client.contact || client.name} size="lg" />
        <div className="min-w-0">
          <p className="text-body leading-snug font-semibold text-ink">{client.contact || "Sin contacto anotado"}</p>
          <p className="tabular text-meta text-text-2">{client.phone || "Sin teléfono"}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 px-4 pb-4 *:flex-1">
        {canCollect ? <WhatsAppButton invoice={invoice} primary={invoice.overdue} compact /> : null}
        {client.phone ? (
          <Button variant="outline" render={<a href={`tel:${client.phone.replace(/\s+/g, "")}`} />} nativeButton={false}>
            <Phone aria-hidden /> Llamar
          </Button>
        ) : null}
      </div>
      <Link
        href={`/clientes?cliente=${client.id}`}
        className="focus-inset flex min-h-12 items-center justify-between gap-3 border-t border-divider px-4 py-2 text-meta text-text-2 transition-colors duration-150 hover:bg-surface active:bg-surface-strong"
      >
        {balance && balance.debe > 0 ? (
          <span>
            Debe en total <strong className="tabular font-semibold text-ink">{formatMoney(balance.debe)}</strong> en {plural(balance.conSaldo, "factura", "facturas")}
          </span>
        ) : (
          <span>Ver cliente: no debe nada</span>
        )}
        <ChevronRight aria-hidden className="h-5 w-5 shrink-0" />
      </Link>
    </section>
  );
}
