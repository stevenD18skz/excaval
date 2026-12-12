"use client";

import { useIsDesktop } from "@/lib/use-is-desktop";
import { Search } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { MobileHeader } from "@/components/layout/mobile-header";
import { DesktopTopbar } from "@/components/layout/desktop-topbar";
import { ClientCard } from "@/components/features/clients/client-card";
import { ClientRow } from "@/components/features/clients/client-row";
import { ClientDetailContent } from "@/components/features/clients/client-detail-content";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { useExcavalData } from "@/lib/excaval/data-context";
import type { Client, InvoiceView } from "@/lib/excaval/types";
import { useInvoiceViews } from "@/lib/excaval/use-views";

function buildHref(base: string, params: URLSearchParams) {
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}

function matchesQuery(client: Client, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return (
    client.name.toLowerCase().includes(needle) ||
    client.contact.toLowerCase().includes(needle) ||
    client.phone.toLowerCase().includes(needle)
  );
}

function statsFor(clientId: string, invoices: InvoiceView[]) {
  const clientInvoices = invoices.filter((i) => i.clientId === clientId);
  const facturado = clientInvoices.reduce((acc, i) => acc + i.amount, 0);
  // Saldo real: incluye facturas con abono parcial (antes se ignoraban y el cliente salía "Al día").
  const porCobrar = clientInvoices.reduce((acc, i) => acc + i.remaining, 0);
  return { facturado, porCobrar, servicesCount: clientInvoices.length };
}

export function ClientesView() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const q = searchParams.get("q") ?? "";
  const selectedId = searchParams.get("cliente");

  const clients = useExcavalData((d) => d.clients);
  const invoices = useInvoiceViews();

  function setParams(mutate: (params: URLSearchParams) => void) {
    const params = new URLSearchParams(searchParams.toString());
    mutate(params);
    router.push(buildHref("/clientes", params));
  }

  function setQuery(value: string) {
    setParams((params) => {
      if (value) params.set("q", value);
      else params.delete("q");
    });
  }

  function clientHref(id: string): string {
    const params = new URLSearchParams(searchParams.toString());
    params.set("cliente", id);
    return buildHref("/clientes", params);
  }

  function closeDetail() {
    setParams((params) => params.delete("cliente"));
  }

  const filtered = clients.filter((c) => matchesQuery(c, q));

  const isDesktop = useIsDesktop();
  const mobileSelected = selectedId ? clients.find((c) => c.id === selectedId) ?? null : null;
  const mobileSelectedInvoices = mobileSelected
    ? invoices.filter((i) => i.clientId === mobileSelected.id)
    : [];

  const deskSelectedId = selectedId ?? clients[0]?.id ?? null;
  const deskSelected = deskSelectedId
    ? clients.find((c) => c.id === deskSelectedId) ?? null
    : null;
  const deskSelectedInvoices = deskSelected
    ? invoices.filter((i) => i.clientId === deskSelected.id)
    : [];

  return (
    <>
      {/* ---------- MÓVIL ---------- */}
      <div className="lg:hidden">
        <MobileHeader title="Clientes" meta={`${clients.length} clientes`} />

        <main className="flex flex-col gap-3.5 px-4 pt-4 pb-[110px]">
          <label className="flex min-h-14 items-center gap-2 border border-border-control bg-paper px-3.5 focus-ring-within">
            <Search aria-hidden className="h-5 w-5 shrink-0 text-text-3" strokeWidth={1.8} />
            <span className="sr-only">Buscar cliente</span>
            <input
              type="search"
              value={q}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar cliente o proyecto"
              className="min-h-12 w-full bg-transparent text-field outline-none placeholder:text-text-3"
            />
          </label>

          <div className="flex flex-col gap-3">
            {filtered.length === 0 ? (
              <p className="border border-dashed border-border-control p-4 text-center text-body text-text-2">
                Ningún cliente coincide con “{q}”.
              </p>
            ) : null}
            {filtered.map((c) => {
              const stats = statsFor(c.id, invoices);
              return (
                <ClientCard
                  key={c.id}
                  client={c}
                  servicesCount={stats.servicesCount}
                  facturado={stats.facturado}
                  porCobrar={stats.porCobrar}
                  href={clientHref(c.id)}
                />
              );
            })}
          </div>
        </main>

        <Sheet
          open={!!mobileSelected && isDesktop === false}
          onOpenChange={(open) => {
            if (!open) closeDetail();
          }}
        >
          <SheetContent
            overlayClassName="lg:hidden"
            side="bottom"
            className="max-h-[92%] gap-0 overflow-y-auto rounded-none border-t-[3px] border-accent-500 bg-paper p-4 shadow-none lg:hidden"
          >
            {mobileSelected ? (
              <ClientDetailContent
                client={mobileSelected}
                invoices={mobileSelectedInvoices}
                size="sm"
              />
            ) : null}
          </SheetContent>
        </Sheet>
      </div>

      {/* ---------- ESCRITORIO ---------- */}
      <div className="hidden lg:flex lg:flex-1 lg:flex-col">
        <DesktopTopbar title="Clientes" />

        <main className="flex-1 overflow-y-auto px-6 py-5 pb-8">
          <div className="grid grid-cols-[360px_1fr] items-start gap-5">
            <div className="flex flex-col gap-3">
              <label className="flex min-h-12 items-center gap-2 border border-border-control bg-paper px-3 focus-ring-within">
                <Search aria-hidden className="h-5 w-5 shrink-0 text-text-3" strokeWidth={1.8} />
                <span className="sr-only">Buscar cliente</span>
                <input
                  type="search"
                  value={q}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar cliente o proyecto"
                  className="min-h-12 w-full bg-transparent text-field outline-none placeholder:text-text-3"
                />
              </label>

              <div className="flex flex-col gap-2">
                {filtered.map((c) => {
                  const stats = statsFor(c.id, invoices);
                  return (
                    <ClientRow
                      key={c.id}
                      client={c}
                      servicesCount={stats.servicesCount}
                      facturado={stats.facturado}
                      porCobrar={stats.porCobrar}
                      href={clientHref(c.id)}
                      active={c.id === deskSelectedId}
                    />
                  );
                })}
              </div>
            </div>

            {deskSelected ? (
              <div className="border border-divider p-5">
                <ClientDetailContent
                  client={deskSelected}
                  invoices={deskSelectedInvoices}
                  size="lg"
                />
              </div>
            ) : null}
          </div>
        </main>
      </div>
    </>
  );
}
