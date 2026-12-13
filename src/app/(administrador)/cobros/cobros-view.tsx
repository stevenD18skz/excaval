"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronRight, Plus, Search } from "lucide-react";
import { useState } from "react";
import { MobileHeader } from "@/components/layout/mobile-header";
import { DesktopTopbar } from "@/components/layout/desktop-topbar";
import { Segmented } from "@/components/shared/segmented";
import { StatCard } from "@/components/shared/stat-card";
import { Money } from "@/components/shared/money";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { InvoiceCard } from "@/components/features/invoices/invoice-card";
import { InvoiceRow } from "@/components/features/invoices/invoice-row";
import { InvoiceDetailOverlay } from "@/components/features/invoices/invoice-detail-overlay";
import { usePanel } from "@/components/features/anotar/panel-context";
import { useConfirmPayments } from "@/components/features/anotar/use-confirm";
import { ContactLine, WhatsAppButton } from "@/components/features/anotar/support-buttons";
import { EmptyState } from "@/components/shared/empty-state";
import { useExcavalData } from "@/lib/excaval/data-context";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { computeMonth, porCobrar, vencidas } from "@/lib/excaval/aggregates";
import { addDays, monthKey, monthName, monthYearLabel, today } from "@/lib/excaval/dates";
import { formatMoney } from "@/lib/excaval/money";
import { useInvoiceViews } from "@/lib/excaval/use-views";
import type { InvoiceView } from "@/lib/excaval/types";

type Tab = "por-cobrar" | "cobradas" | "clientes";
type Filtro = "todas" | "vencidas" | "pronto" | "abono";
type Periodo = "mes" | "anterior" | "todas";

function buildHref(params: URLSearchParams) {
  const qs = params.toString();
  return qs ? `/cobros?${qs}` : "/cobros";
}

/** Cobros (D-009): Por cobrar · Cobradas · Clientes. */
export function CobrosView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tab = (searchParams.get("tab") as Tab) || "por-cobrar";
  const filtro = (searchParams.get("f") as Filtro) || "todas";
  const periodo = (searchParams.get("p") as Periodo) || "mes";
  const facturaId = searchParams.get("factura");

  const rawInvoices = useExcavalData((d) => d.invoices);
  const expenses = useExcavalData((d) => d.expenses);
  const clients = useExcavalData((d) => d.clients);
  const payments = useExcavalData((d) => d.payments);
  const invoices = useInvoiceViews();
  const actions = useExcavalActions();
  const { open } = usePanel();
  const confirm = useConfirmPayments();

  const hoy = today();
  const pronto = addDays(hoy, 7);
  const mesKey = monthKey(hoy);
  const mes = computeMonth(mesKey, rawInvoices, payments, expenses);
  const mesNombre = monthName(mesKey);
  const pendienteTotal = porCobrar(invoices);
  const vencidasCount = vencidas(invoices);
  const clientName = (id: string) => clients.find((c) => c.id === id)?.name ?? "Cliente";

  function setParam(key: string, value: string | null) {
    const params = new URLSearchParams(searchParams.toString());
    if (value === null) params.delete(key);
    else params.set(key, value);
    if (key === "tab") {
      params.delete("f");
      params.delete("p");
    }
    router.push(buildHref(params));
  }

  const pendientes = invoices
    .filter((i) => i.status !== "PAID")
    .sort((a, b) => Number(b.overdue) - Number(a.overdue) || a.dueOn.localeCompare(b.dueOn));
  const filtroCount: Record<Filtro, number> = {
    todas: pendientes.length,
    vencidas: pendientes.filter((i) => i.overdue).length,
    pronto: pendientes.filter((i) => !i.overdue && i.dueOn <= pronto).length,
    abono: pendientes.filter((i) => i.paidAmount > 0).length,
  };
  const porCobrarList = pendientes.filter((i) =>
    filtro === "vencidas"
      ? i.overdue
      : filtro === "pronto"
        ? !i.overdue && i.dueOn <= pronto
        : filtro === "abono"
          ? i.paidAmount > 0
          : true
  );

  const anterior = monthKey(addDays(`${mesKey}-01`, -1));
  const cobradas = invoices
    .filter((i) => i.status === "PAID")
    .filter((i) =>
      periodo === "mes"
        ? i.paidOn && monthKey(i.paidOn) === mesKey
        : periodo === "anterior"
          ? i.paidOn && monthKey(i.paidOn) === anterior
          : true
    )
    .sort((a, b) => (b.paidOn ?? "").localeCompare(a.paidOn ?? ""));

  const tabOptions = [
    { value: "por-cobrar", label: "Por cobrar", count: pendientes.length },
    { value: "cobradas", label: "Cobradas" },
    { value: "clientes", label: "Clientes", count: clients.length },
  ];

  const selectedInvoice = facturaId ? (invoices.find((i) => i.id === facturaId) ?? null) : null;
  const selectedClient = selectedInvoice ? (clients.find((c) => c.id === selectedInvoice.clientId) ?? null) : null;

  function invoiceHref(id: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("factura", id);
    return buildHref(params);
  }

  function actionsFor(inv: InvoiceView) {
    if (!actions.canWrite || inv.status === "PAID") return null;
    return (
      <>
        <ContactLine invoice={inv} />
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" variant="outline" onClick={() => open({ kind: "me-pagaron", invoiceId: inv.id })}>
            Abonaron
          </Button>
          <Button type="button" onClick={() => confirm.paidInFull(inv)}>
            Ya pagó todo
          </Button>
        </div>
        <WhatsAppButton invoice={inv} className="w-full" />
      </>
    );
  }

  const filtroChips = (
    <div className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:px-0">
    <Segmented
      label="Filtrar por cobrar"
      value={filtro}
      onChange={(v) => setParam("f", v === "todas" ? null : v)}
      options={[
        { value: "todas", label: "Todas", count: filtroCount.todas },
        { value: "vencidas", label: "Vencidas", count: filtroCount.vencidas },
        { value: "pronto", label: "Por vencer", count: filtroCount.pronto },
        { value: "abono", label: "Con abono", count: filtroCount.abono },
      ]}
      className="min-w-max"
    />
    </div>
  );
  const periodoChips = (
    <Segmented
      label="Periodo"
      value={periodo}
      onChange={(v) => setParam("p", v === "mes" ? null : v)}
      options={[
        { value: "mes", label: "Este mes" },
        { value: "anterior", label: "Mes anterior" },
        { value: "todas", label: "Todas" },
      ]}
    />
  );

  const emptyPorCobrar =
    pendientes.length === 0 ? (
      <EmptyState
        title="Ningún cliente te debe"
        text="Cuando anotes una factura aparecerá aquí hasta que te paguen."
        action={actions.canWrite ? { label: "Anotar nueva factura", onClick: () => open({ kind: "factura" }) } : undefined}
      />
    ) : porCobrarList.length === 0 ? (
      <EmptyState
        title="No hay resultados con este filtro"
        text="No encontramos facturas que coincidan con lo que elegiste."
        action={{ label: "Ver todas", onClick: () => setParam("f", null) }}
      />
    ) : null;
  const emptyCobradas =
    cobradas.length === 0 ? (
      <EmptyState
        title="No hay facturas cobradas en este periodo"
        text="Cuando marques una factura como pagada pasará a esta lista."
      />
    ) : null;

  return (
    <>
      {/* ---------- MÓVIL ---------- */}
      <div className="lg:hidden">
        <MobileHeader title="Cobros" meta={`${pendientes.length} por cobrar`} />
        <main className="flex flex-col gap-4 px-4 pt-4 pb-[110px]">
          <div className="border border-ink bg-accent-100 p-4">
            <div className="text-label font-semibold text-accent-ink">Me deben</div>
            <div className="tabular mt-1 font-heading text-hero font-bold text-ink">
              <Money value={pendienteTotal} />
            </div>
            <div className="mt-1 text-meta text-accent-ink">
              {pendientes.length} facturas · {vencidasCount} vencida{vencidasCount === 1 ? "" : "s"}
            </div>
          </div>
          <StatCard
            label={`Cobrado en ${mesNombre}`}
            labelClassName="text-status-working-text"
            value={<Money value={mes.entro} />}
          />

          <Segmented label="Sección de cobros" value={tab} onChange={(v) => setParam("tab", v === "por-cobrar" ? null : v)} options={tabOptions} />

          {tab === "por-cobrar" ? (
            <>
              {pendientes.length > 0 ? filtroChips : null}
              {emptyPorCobrar}
              <div className="flex flex-col gap-3">
                {porCobrarList.map((inv) => (
                  <InvoiceCard
                    key={inv.id}
                    invoice={inv}
                    clientName={clientName(inv.clientId)}
                    href={invoiceHref(inv.id)}
                    actions={actionsFor(inv)}
                  />
                ))}
              </div>
            </>
          ) : null}

          {tab === "cobradas" ? (
            <>
              {periodoChips}
              {emptyCobradas}
              <div className="flex flex-col gap-3">
                {cobradas.map((inv) => (
                  <InvoiceCard key={inv.id} invoice={inv} clientName={clientName(inv.clientId)} href={invoiceHref(inv.id)} />
                ))}
              </div>
            </>
          ) : null}

          {tab === "clientes" ? <ClientesList invoices={invoices} /> : null}
        </main>
      </div>

      {/* ---------- ESCRITORIO ---------- */}
      <div className="hidden lg:flex lg:flex-1 lg:flex-col">
        <DesktopTopbar title={`Cobros · ${monthYearLabel(mesKey)}`} />
        <main className="flex-1 overflow-y-auto px-6 py-5 pb-8">
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-3 gap-3.5">
              <div className="border border-ink bg-accent-100 p-4">
                <div className="text-label font-semibold text-accent-ink">Me deben</div>
                <div className="tabular mt-1.5 font-heading text-title font-bold text-ink">
                  <Money value={pendienteTotal} />
                </div>
                <div className="mt-1 text-meta text-accent-ink">
                  {pendientes.length} facturas · {vencidasCount} vencida{vencidasCount === 1 ? "" : "s"}
                </div>
              </div>
              <StatCard
                label={`Cobrado en ${mesNombre}`}
                labelClassName="text-status-working-text"
                value={<Money value={mes.entro} />}
              />
              <StatCard label={`Facturado en ${mesNombre}`} value={<Money value={mes.facturado} />} />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Segmented
                label="Sección de cobros"
                size="desktop"
                value={tab}
                onChange={(v) => setParam("tab", v === "por-cobrar" ? null : v)}
                options={tabOptions}
                className="shrink-0"
              />
              {tab === "por-cobrar" && pendientes.length > 0 ? <div className="shrink-0">{filtroChips}</div> : null}
              {tab === "cobradas" ? <div className="shrink-0">{periodoChips}</div> : null}
            </div>

            {tab === "por-cobrar" ? (
              <>
                {emptyPorCobrar}
                {porCobrarList.length > 0 ? (
                  <div className="border border-divider">
                    {porCobrarList.map((inv) => (
                      <InvoiceRow
                        key={inv.id}
                        invoice={inv}
                        clientName={clientName(inv.clientId)}
                        detailHref={invoiceHref(inv.id)}
                        onMarkPaid={() => confirm.paidInFull(inv)}
                        canWrite={actions.canWrite}
                        extra={
                          <>
                            <WhatsAppButton invoice={inv} />
                            <Button type="button" variant="outline" onClick={() => open({ kind: "me-pagaron", invoiceId: inv.id })}>
                              Abonaron
                            </Button>
                          </>
                        }
                      />
                    ))}
                  </div>
                ) : null}
              </>
            ) : null}

            {tab === "cobradas" ? (
              <>
                {emptyCobradas}
                {cobradas.length > 0 ? (
                  <div className="border border-divider">
                    {cobradas.map((inv) => (
                      <InvoiceRow
                        key={inv.id}
                        invoice={inv}
                        clientName={clientName(inv.clientId)}
                        detailHref={invoiceHref(inv.id)}
                        onMarkPaid={() => undefined}
                        canWrite={false}
                      />
                    ))}
                  </div>
                ) : null}
              </>
            ) : null}

            {tab === "clientes" ? <ClientesList invoices={invoices} /> : null}
          </div>
        </main>
      </div>

      <InvoiceDetailOverlay
        invoice={selectedInvoice}
        client={selectedClient}
        payments={payments}
        open={!!selectedInvoice}
        onOpenChange={(o) => {
          if (!o) setParam("factura", null);
        }}
        onMarkPaid={() => selectedInvoice && confirm.paidInFull(selectedInvoice, () => setParam("factura", null))}
        onAddAbono={(id, amount, note) => actions.addAbono(id, amount, note)}
        onPartial={(id) => {
          setParam("factura", null);
          open({ kind: "me-pagaron", invoiceId: id });
        }}
      />
    </>
  );
}

/** Pestaña Clientes: los que deben primero (mayor saldo arriba), luego A–Z. */
function ClientesList({ invoices }: { invoices: InvoiceView[] }) {
  const clients = useExcavalData((d) => d.clients);
  const actions = useExcavalActions();
  const { open } = usePanel();
  const [query, setQuery] = useState("");
  const [solo, setSolo] = useState<"todos" | "deben" | "aldia">("todos");

  const saldo = new Map<string, number>();
  for (const inv of invoices) saldo.set(inv.clientId, (saldo.get(inv.clientId) ?? 0) + inv.remaining);
  const q = query.trim().toLowerCase();
  const rows = clients
    .map((c) => ({ ...c, debe: saldo.get(c.id) ?? 0 }))
    .filter((c) => !q || c.name.toLowerCase().includes(q) || c.phone.includes(q) || c.contact.toLowerCase().includes(q))
    .filter((c) => (solo === "deben" ? c.debe > 0 : solo === "aldia" ? c.debe === 0 : true))
    .sort((a, b) => b.debe - a.debe || a.name.localeCompare(b.name));
  const deben = clients.filter((c) => (saldo.get(c.id) ?? 0) > 0).length;

  if (clients.length === 0) {
    return (
      <EmptyState
        title="Todavía no hay clientes"
        text="Agrega tu primer cliente para llevar sus facturas y cobros."
        action={actions.canWrite ? { label: "Agregar cliente", onClick: () => open({ kind: "cliente" }) } : undefined}
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {actions.canWrite ? (
        <Button type="button" variant="outline" onClick={() => open({ kind: "cliente" })} className="self-start">
          <Plus aria-hidden /> Nuevo cliente
        </Button>
      ) : null}
      <div className="flex min-h-14 items-center gap-2 border border-border-control px-3.5 focus-ring-within">
        <Search aria-hidden className="h-5 w-5 text-text-2" />
        <input
          aria-label="Buscar cliente o teléfono"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar cliente o teléfono"
          className="w-full bg-transparent text-field text-ink outline-none"
        />
      </div>
      <Segmented
        label="Filtrar clientes"
        value={solo}
        onChange={(v) => setSolo(v as typeof solo)}
        options={[
          { value: "todos", label: "Todos", count: clients.length },
          { value: "deben", label: "Deben", count: deben },
          { value: "aldia", label: "Al día", count: clients.length - deben },
        ]}
      />
      {rows.length === 0 ? (
        <EmptyState
          title="No hay resultados con esta búsqueda"
          text="No encontramos clientes que coincidan."
          action={{ label: "Limpiar búsqueda", onClick: () => { setQuery(""); setSolo("todos"); } }}
        />
      ) : null}
      <ul className="flex flex-col gap-2">
        {rows.map((c) => (
          <li key={c.id}>
            <Link
              href={`/clientes?cliente=${c.id}`}
              className="flex min-h-16 items-center gap-3 border border-divider p-3 hover:bg-surface"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-body font-semibold text-ink">{c.name}</span>
                <span className="block text-meta text-text-2">
                  {c.contact || "Sin contacto"}
                  {c.phone ? ` · ${c.phone}` : ""}
                </span>
              </span>
              {c.debe > 0 ? (
                <span className="text-right">
                  <span className="block text-label text-accent-ink">Debe</span>
                  <span className="tabular block text-body font-bold text-ink">{formatMoney(c.debe)}</span>
                </span>
              ) : (
                <StatusBadge tone="working">Al día</StatusBadge>
              )}
              <ChevronRight aria-hidden className="h-5 w-5 shrink-0 text-text-3" strokeWidth={1.8} />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
