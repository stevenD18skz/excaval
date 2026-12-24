"use client";

import { MessageCircle, Pencil, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ActionBar, FormBody, FormHeader } from "@/components/features/forms/form-kit";
import { usePanel } from "@/components/features/anotar/panel-context";
import { DetailFigure } from "@/components/shared/detail";
import { DetailMissing, DetailOverlay } from "@/components/shared/detail-overlay";
import { CollapsibleGroup, ListRow } from "@/components/shared/list";
import { StatusBadge, invoiceStatusLabel, invoiceStatusTone } from "@/components/shared/status-badge";
import { useExcavalData } from "@/lib/excaval/data-context";
import { formatMoney } from "@/lib/excaval/money";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { useInvoiceViews } from "@/lib/excaval/use-views";
import { clienteMessage, whatsappHref } from "@/lib/excaval/whatsapp";
import { plural } from "@/lib/utils";

/** Ficha de un cliente (`?cliente=`): cuánto debe, cómo contactarlo y sus facturas. */
export function ClientDetailOverlay({ clientId, onClose }: { clientId: string | null; onClose: () => void }) {
  return (
    <DetailOverlay open={!!clientId} onClose={onClose} wide>
      {clientId ? <ClientDetail key={clientId} clientId={clientId} onClose={onClose} /> : null}
    </DetailOverlay>
  );
}

function ClientDetail({ clientId, onClose }: { clientId: string; onClose: () => void }) {
  const client = useExcavalData((d) => d.clients.find((c) => c.id === clientId));
  const me = useExcavalData((d) => d.me);
  const all = useInvoiceViews();
  const { canWrite } = useExcavalActions();
  const { open } = usePanel();

  if (!client) {
    return (
      <DetailMissing
        title="Cliente"
        text="No encontramos este cliente. Puede que ya no esté activo."
        action="Ver todos los clientes"
        onAction={onClose}
      />
    );
  }

  const invoices = all.filter((i) => i.clientId === client.id);
  const abiertas = invoices.filter((i) => i.remaining > 0);
  const pagadas = invoices.filter((i) => i.remaining <= 0);
  const debe = abiertas.reduce((acc, i) => acc + i.remaining, 0);
  const facturado = invoices.reduce((acc, i) => acc + i.amount, 0);
  const wa = whatsappHref(
    client.phone,
    clienteMessage({ contact: client.contact, me: me.name, client: client.name, total: debe, count: abiertas.length })
  );
  const cobrar = canWrite && debe > 0 && wa;

  const fila = (inv: (typeof invoices)[number]) => (
    <ListRow
      key={inv.id}
      href={`/cobros?factura=${inv.id}`}
      title={inv.concept}
      sub={inv.dateLabel}
      note={<StatusBadge tone={invoiceStatusTone(inv)}>{invoiceStatusLabel(inv)}</StatusBadge>}
      amount={formatMoney(inv.remaining > 0 ? inv.remaining : inv.amount)}
      amountSub={inv.remaining > 0 && inv.remaining < inv.amount ? `de ${formatMoney(inv.amount)}` : undefined}
    />
  );

  return (
    <>
      <FormHeader title={client.name} subtitle={[client.contact, client.phone].filter(Boolean).join(" · ") || "Sin contacto anotado"} />
      <FormBody ground>
        <DetailFigure
          className="bg-paper"
          label={debe > 0 ? "Te debe" : "Está al día"}
          value={formatMoney(debe)}
          sub={
            invoices.length > 0
              ? `Le has facturado ${formatMoney(facturado)} en ${plural(invoices.length, "servicio", "servicios")}`
              : "Todavía no tiene facturas"
          }
        />
        <CollapsibleGroup title="Facturas por cobrar" meta={String(abiertas.length)} items={abiertas.map(fila)} />
        <CollapsibleGroup title="Facturas pagadas" meta={String(pagadas.length)} items={pagadas.map(fila)} />
        {canWrite ? (
          <Button type="button" variant="outline" onClick={() => open({ kind: "telefono", clientId: client.id })}>
            <Pencil aria-hidden /> {client.phone ? "Cambiar teléfono o contacto" : "Agregar teléfono"}
          </Button>
        ) : null}
      </FormBody>
      {client.phone ? (
        <ActionBar>
          {cobrar ? (
            <Button render={<a href={wa} target="_blank" rel="noopener noreferrer" />} nativeButton={false} size="lg">
              <MessageCircle aria-hidden /> Cobrar por WhatsApp
            </Button>
          ) : null}
          <Button
            render={<a href={`tel:${client.phone.replace(/\s+/g, "")}`} />}
            nativeButton={false}
            size={cobrar ? "default" : "lg"}
            variant={cobrar ? "outline" : "default"}
          >
            <Phone aria-hidden /> Llamar a {client.contact.split(" ")[0] || client.name}
          </Button>
        </ActionBar>
      ) : null}
    </>
  );
}
