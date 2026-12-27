"use client";

import Link from "@/components/shared/enlace";
import { ChevronRight, MessageCircle, Pencil, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ActionBar, FormBody, FormHeader } from "@/components/features/forms/form-kit";
import { usePanel } from "@/components/features/anotar/panel-context";
import { DetailMissing, DetailOverlay } from "@/components/shared/detail-overlay";
import { EmptyState } from "@/components/shared/empty-state";
import { InitialsTile } from "@/components/shared/item-card";
import { GroupHeader } from "@/components/shared/list";
import { Plate } from "@/components/shared/plate";
import { ProgressBar } from "@/components/shared/progress-bar";
import { StatusBadge, invoiceStatusLabel, invoiceStatusTone } from "@/components/shared/status-badge";
import { useExcavalData } from "@/lib/excaval/data-context";
import { formatMoney, paidPercent } from "@/lib/excaval/money";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import type { Client, InvoiceView } from "@/lib/excaval/types";
import { useInvoiceViews } from "@/lib/excaval/use-views";
import { clienteMessage, whatsappHref } from "@/lib/excaval/whatsapp";
import { cn, plural } from "@/lib/utils";

/** Todo lo que se sabe de un cliente: lo comparten la hoja del celular y el panel de escritorio. */
function useClientAccount(client: Client | undefined) {
  const me = useExcavalData((d) => d.me);
  const machines = useExcavalData((d) => d.machines);
  const all = useInvoiceViews();
  const { canWrite } = useExcavalActions();
  if (!client) return null;
  const invoices = all
    .filter((i) => i.clientId === client.id)
    // Primero lo que debe, lo más atrasado arriba; después lo pagado, de lo más nuevo a lo más viejo.
    .sort((a, b) => Number(b.remaining > 0) - Number(a.remaining > 0) || (a.remaining > 0 ? a.dueOn.localeCompare(b.dueOn) : b.issuedOn.localeCompare(a.issuedOn)));
  const debe = invoices.reduce((acc, i) => acc + i.remaining, 0);
  const wa = whatsappHref(
    client.phone,
    clienteMessage({ contact: client.contact, me: me.name, client: client.name, total: debe, count: invoices.filter((i) => i.remaining > 0).length })
  );
  return {
    invoices,
    debe,
    facturado: invoices.reduce((acc, i) => acc + i.amount, 0),
    enObra: machines.filter((m) => m.status === "WORKING" && m.client === client.name),
    cobrar: canWrite && debe > 0 && wa ? wa : null,
    canWrite,
  };
}

type Account = NonNullable<ReturnType<typeof useClientAccount>>;

const contacto = (c: Client) => [c.contact, c.phone].filter(Boolean).join(" · ") || "Sin contacto anotado";

/** Ficha de un cliente (`?cliente=`) en el celular. */
export function ClientDetailOverlay({ clientId, onClose }: { clientId: string | null; onClose: () => void }) {
  return (
    <DetailOverlay open={!!clientId} onClose={onClose}>
      {clientId ? <ClientSheet key={clientId} clientId={clientId} onClose={onClose} /> : null}
    </DetailOverlay>
  );
}

function ClientSheet({ clientId, onClose }: { clientId: string; onClose: () => void }) {
  const client = useExcavalData((d) => d.clients.find((c) => c.id === clientId));
  const account = useClientAccount(client);
  if (!client || !account) {
    return (
      <DetailMissing title="Cliente" text="No encontramos este cliente. Puede que ya no esté activo." action="Ver todos los clientes" onAction={onClose} />
    );
  }
  return (
    <>
      <FormHeader leading={<InitialsTile name={client.name} />} title={client.name} subtitle={contacto(client)} />
      <FormBody ground>
        <AccountSummary account={account} />
        <History account={account} />
        <EditContact client={client} account={account} />
      </FormBody>
      {client.phone ? (
        <ActionBar>
          <Collect account={account} />
          <Call client={client} primary={!account.cobrar} />
        </ActionBar>
      ) : null}
    </>
  );
}

/** La misma ficha, fija al lado de la lista en escritorio (D-052). */
export function ClientPanel({ client }: { client: Client }) {
  const account = useClientAccount(client)!;
  return (
    <section aria-label={`Ficha de ${client.name}`} className="@container flex flex-col gap-6 rounded-lg bg-paper p-6 shadow-card">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
        <div className="flex min-w-0 flex-1 basis-80 items-center gap-4">
          <InitialsTile name={client.name} size="lg" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h2 className="text-title leading-tight font-bold text-ink">{client.name}</h2>
              <StatusBadge tone={account.debe > 0 ? "available" : "working"}>{account.debe > 0 ? "Debe" : "Al día"}</StatusBadge>
            </div>
            <p className="text-body text-text-2">{contacto(client)}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Collect account={account} />
          {client.phone ? <Call client={client} primary={false} /> : null}
          <EditContact client={client} account={account} short />
        </div>
      </div>
      <AccountSummary account={account} />
      <History account={account} />
    </section>
  );
}

function Collect({ account }: { account: Account }) {
  if (!account.cobrar) return null;
  return (
    <Button render={<a href={account.cobrar} target="_blank" rel="noopener noreferrer" />} nativeButton={false} size="lg">
      <MessageCircle aria-hidden /> Cobrar por WhatsApp
    </Button>
  );
}

function Call({ client, primary }: { client: Client; primary: boolean }) {
  return (
    <Button render={<a href={`tel:${client.phone.replace(/\s+/g, "")}`} />} nativeButton={false} size="lg" variant={primary ? "default" : "outline"}>
      <Phone aria-hidden /> Llamar a {client.contact.split(" ")[0] || client.name}
    </Button>
  );
}

function EditContact({ client, account, short = false }: { client: Client; account: Account; short?: boolean }) {
  const { open } = usePanel();
  if (!account.canWrite) return null;
  return (
    <Button type="button" variant="outline" size="lg" onClick={() => open({ kind: "telefono", clientId: client.id })}>
      <Pencil aria-hidden /> {client.phone ? (short ? "Cambiar contacto" : "Cambiar teléfono o contacto") : "Agregar teléfono"}
    </Button>
  );
}

function AccountSummary({ account: { invoices, debe, facturado, enObra } }: { account: Account }) {
  const pagado = facturado - debe;
  const box = "rounded-lg p-4 ring-1 ring-inset";
  return (
    <div className="@container flex flex-col gap-3">
      <dl className="grid grid-cols-2 gap-2 lg:gap-3 @3xl:grid-cols-4">
        <div className={cn(box, "col-span-2 @md:col-span-1", debe > 0 ? "bg-accent-100 ring-ink" : "bg-status-working-bg ring-status-working")}>
          <dt className="text-meta font-semibold text-ink">{debe > 0 ? "Te debe" : "Está al día"}</dt>
          <dd className="tabular text-title leading-tight font-bold whitespace-nowrap text-ink">{formatMoney(debe)}</dd>
        </div>
        {[
          { label: "Facturado en total", value: formatMoney(facturado) },
          { label: "Ya te pagó", value: formatMoney(pagado) },
          { label: "Servicios", value: String(invoices.length), wide: true },
        ].map((d) => (
          <div key={d.label} className={cn(box, "bg-paper ring-divider", d.wide && "col-span-2 flex items-center justify-between @md:col-span-1 @md:block")}>
            <dt className="text-meta text-text-2">{d.label}</dt>
            <dd className="tabular text-section leading-tight font-bold whitespace-nowrap text-ink lg:text-figure">{d.value}</dd>
          </div>
        ))}
      </dl>
      {facturado > 0 && debe > 0 ? (
        <div>
          <ProgressBar pct={(pagado / facturado) * 100} />
          <p className="tabular mt-1.5 text-meta text-text-2">Ha pagado el {paidPercent(pagado, facturado)}% de lo facturado</p>
        </div>
      ) : null}
      {enObra.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 text-meta text-text-2">
          <span>Trabajando ahora con este cliente:</span>
          {enObra.map((m) => (
            <Link key={m.code} href={`/maquinas?maquina=${m.code}`} aria-label={`${m.code}, ${m.name}`} className="inline-flex min-h-12 items-center">
              <Plate size="lg">{m.code}</Plate>
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** Columnas de la tabla cuando hay ancho; en el celular cada factura es una tarjeta. */
const COLS = "@3xl:grid @3xl:grid-cols-[minmax(0,1fr)_7.5rem_10.5rem_9rem_9rem_1.5rem] @3xl:items-center @3xl:gap-4";

function History({ account: { invoices } }: { account: Account }) {
  if (invoices.length === 0) return <EmptyState title="Todavía no tiene facturas" text="Cuando le anotes un servicio, aquí queda el historial." />;
  return (
    <section>
      <GroupHeader title="Historial de servicios" meta={plural(invoices.length, "factura", "facturas")} />
      <div aria-hidden className={cn("hidden px-4 pb-2 text-label font-semibold text-text-2", COLS)}>
        <span>Servicio</span>
        <span>Fecha</span>
        <span>Estado</span>
        <span className="text-right">Facturado</span>
        <span className="text-right">Falta</span>
      </div>
      <ul className="flex flex-col gap-2">
        {invoices.map((inv) => (
          <HistoryRow key={inv.id} invoice={inv} />
        ))}
      </ul>
    </section>
  );
}

function HistoryRow({ invoice: inv }: { invoice: InvoiceView }) {
  const debe = inv.remaining > 0;
  return (
    <li>
      <Link
        href={`/cobros?factura=${inv.id}`}
        className={cn("block rounded-lg bg-paper px-4 py-3 shadow-card transition-colors duration-150 hover:bg-surface active:bg-surface-strong", COLS)}
      >
        <span className="flex items-start justify-between gap-3 @3xl:block">
          <span className="min-w-0">
            <span className="block text-body leading-snug font-semibold text-ink">{inv.concept}</span>
            <span className="block text-meta text-text-3">{inv.reference}</span>
          </span>
          <ChevronRight aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-text-3 @3xl:hidden" />
        </span>
        <span className="mt-2 flex items-center justify-between gap-3 @3xl:contents">
          <span className="text-meta text-text-2">{inv.dateLabel}</span>
          <StatusBadge tone={invoiceStatusTone(inv)} className="justify-self-start">
            {invoiceStatusLabel(inv)}
          </StatusBadge>
        </span>
        <span className="mt-2 flex items-baseline justify-between gap-3 border-t border-divider pt-2 @3xl:contents">
          <span className="tabular text-meta whitespace-nowrap text-text-2 @3xl:text-right @3xl:text-body @3xl:text-ink">
            <span className="@3xl:sr-only">Facturado </span>
            {formatMoney(inv.amount)}
          </span>
          <span className={cn("tabular font-heading text-section leading-tight font-bold whitespace-nowrap @3xl:text-right", debe ? "text-ink" : "text-status-working-text")}>
            <span className={cn("font-sans text-meta font-normal text-text-2", "@3xl:sr-only")}>{debe ? "Falta " : ""}</span>
            {debe ? formatMoney(inv.remaining) : "Pagada"}
          </span>
        </span>
        <ChevronRight aria-hidden className="hidden h-5 w-5 text-text-3 @3xl:block" />
      </Link>
    </li>
  );
}
