"use client";

import { PageShell } from "@/components/layout/page-shell";
import { Hero, type HeroTone } from "@/components/layout/hero";
import { Segmented } from "@/components/shared/segmented";
import { ChipFilter } from "@/components/shared/chip-filter";
import { CardGroup } from "@/components/shared/item-card";
import { EmptyState } from "@/components/shared/empty-state";
import { ClientList } from "@/components/features/clients/client-list";
import { InvoiceCard } from "@/components/features/invoices/invoice-card";
import { InvoiceDetailOverlay } from "@/components/features/invoices/invoice-detail-overlay";
import { usePanel } from "@/components/features/anotar/panel-context";
import { useExcavalData } from "@/lib/excaval/data-context";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { computeMonth, porCobrar } from "@/lib/excaval/aggregates";
import { addDays, monthKey, monthName, shiftMonth, today } from "@/lib/excaval/dates";
import { formatMoney } from "@/lib/excaval/money";
import { useInvoiceViews } from "@/lib/excaval/use-views";
import { useUrlParams } from "@/lib/excaval/use-url-params";
import type { InvoiceView } from "@/lib/excaval/types";
import { plural } from "@/lib/utils";

const FILTRO_LABEL: Record<string, string> = {
  vencidas: "Vencidas",
  pronto: "Vencen esta semana",
  abono: "Con abono",
  despues: "Vencen más adelante",
};

const suma = (list: InvoiceView[]) => formatMoney(porCobrar(list));

/** Cobros (D-009, D-052): quién debe, agrupado por urgencia, con las acciones en cada tarjeta. */
export function CobrosView() {
  const { params, href, set } = useUrlParams("/cobros");
  const tab = params.get("tab") ?? "por-cobrar";
  const filtro = params.get("f");
  const periodo = params.get("p") ?? "mes";
  const facturaId = params.get("factura");

  const rawInvoices = useExcavalData((d) => d.invoices);
  const expenses = useExcavalData((d) => d.expenses);
  const clients = useExcavalData((d) => d.clients);
  const payments = useExcavalData((d) => d.payments);
  const invoices = useInvoiceViews();
  const actions = useExcavalActions();
  const { open } = usePanel();

  const hoy = today();
  const mesKey = monthKey(hoy);
  const mes = computeMonth(mesKey, rawInvoices, payments, expenses);
  const clientName = new Map(clients.map((c) => [c.id, c.name]));

  const pendientes = invoices.filter((i) => i.status !== "PAID").sort((a, b) => a.dueOn.localeCompare(b.dueOn));
  const vencidas = pendientes.filter((i) => i.overdue);
  const semana = pendientes.filter((i) => !i.overdue && i.dueOn <= addDays(hoy, 7));
  const despues = pendientes.filter((i) => i.dueOn > addDays(hoy, 7));
  const conAbono = pendientes.filter((i) => i.paidAmount > 0);
  const facturadas = invoices.filter((i) => monthKey(i.issuedOn) === mesKey).length;
  const filtradas =
    filtro === "vencidas" ? vencidas : filtro === "pronto" ? semana : filtro === "despues" ? despues : filtro === "abono" ? conAbono : null;

  const cobradas = invoices
    .filter((i) => i.status === "PAID")
    .filter((i) => periodo === "todas" || (i.paidOn && monthKey(i.paidOn) === (periodo === "anterior" ? shiftMonth(mesKey, -1) : mesKey)))
    .sort((a, b) => (b.paidOn ?? "").localeCompare(a.paidOn ?? ""));

  const row = (inv: InvoiceView) => (
    <InvoiceCard key={inv.id} invoice={inv} clientName={clientName.get(inv.clientId) ?? "Cliente"} href={href({ factura: inv.id })} />
  );

  const casilla = (key: string, label: string, list: InvoiceView[], tone: HeroTone) => ({
    key,
    label,
    tone,
    amount: porCobrar(list),
    value: suma(list),
    active: filtro === key,
    onClick: () => set({ f: filtro === key ? null : key }),
  });
  const panel = (
    <Hero
      label="Te deben"
      value={suma(pendientes)}
      sub={plural(pendientes.length, "factura con saldo", "facturas con saldo")}
      partsLabel="Filtrar por cobrar"
      parts={[
        casilla("vencidas", "Vencido", vencidas, "loss"),
        casilla("pronto", "Esta semana", semana, "soon"),
        casilla("despues", "Más adelante", despues, "rest"),
      ]}
      stats={[
        { label: `Cobrado en ${monthName(mesKey)}`, value: formatMoney(mes.entro), note: plural(mes.pagosRecibidos, "pago recibido", "pagos recibidos") },
        { label: `Facturado en ${monthName(mesKey)}`, value: formatMoney(mes.facturado), note: plural(facturadas, "factura nueva", "facturas nuevas") },
      ]}
    />
  );
  const filtros = (
    <ChipFilter
      label="Mostrar"
      value={filtro ?? "todas"}
      onChange={(v) => set({ f: v === "todas" ? null : v })}
      options={[
        { value: "todas", label: "Todas", count: pendientes.length },
        { value: "vencidas", label: "Vencidas", count: vencidas.length },
        { value: "pronto", label: "Esta semana", count: semana.length },
        { value: "despues", label: "Más adelante", count: despues.length },
        { value: "abono", label: "Con abono", count: conAbono.length },
      ]}
    />
  );

  return (
    <PageShell title="Cobros">
      <Segmented
        band
        label="Sección de cobros"
        value={tab}
        onChange={(v) => set({ tab: v === "por-cobrar" ? null : v, f: null, p: null })}
        options={[
          { value: "por-cobrar", label: "Por cobrar", count: pendientes.length },
          { value: "cobradas", label: "Cobradas" },
          { value: "clientes", label: "Clientes", count: clients.length },
        ]}
        className="lg:w-[520px]"
      />

      {tab === "clientes" ? (
        <ClientList hrefFor={(id) => `/clientes?cliente=${id}`} />
      ) : tab === "cobradas" ? (
        <>
          <ChipFilter
            label="Periodo"
            value={periodo}
            onChange={(v) => set({ p: v === "mes" ? null : v })}
            options={[
              { value: "mes", label: "Este mes" },
              { value: "anterior", label: "Mes anterior" },
              { value: "todas", label: "Todas" },
            ]}
          />
          {cobradas.length > 0 ? (
            <CardGroup title="Pagadas" meta={formatMoney(cobradas.reduce((a, i) => a + i.amount, 0))} limit={8}>
              {cobradas.map(row)}
            </CardGroup>
          ) : (
            <EmptyState title="Ninguna factura pagada en este periodo" text="Cuando un cliente termine de pagar, su factura pasa a esta lista." />
          )}
        </>
      ) : pendientes.length === 0 ? (
        <EmptyState
          title="Ningún cliente te debe"
          text="Cuando anotes una factura aparecerá aquí hasta que te paguen."
          action={actions.canWrite ? { label: "Anotar nueva factura", onClick: () => open({ kind: "factura" }) } : undefined}
        />
      ) : filtradas ? (
        <>
          {panel}
          {filtros}
          {filtradas.length > 0 ? (
            <CardGroup title={FILTRO_LABEL[filtro!]} meta={suma(filtradas)}>
              {filtradas.map(row)}
            </CardGroup>
          ) : (
            <EmptyState title="No hay facturas así ahora" text="Quita el filtro para ver todo lo que te deben." action={{ label: "Ver todas", onClick: () => set({ f: null }) }} />
          )}
        </>
      ) : (
        <>
          {panel}
          {filtros}
          {vencidas.length > 0 ? (
            <CardGroup title="Vencidas" meta={suma(vencidas)} tone="danger">
              {vencidas.map(row)}
            </CardGroup>
          ) : null}
          {semana.length > 0 ? (
            <CardGroup title="Esta semana" meta={suma(semana)}>
              {semana.map(row)}
            </CardGroup>
          ) : null}
          <CardGroup title="Más adelante" meta={suma(despues)} limit={8}>
            {despues.map(row)}
          </CardGroup>
        </>
      )}

      <InvoiceDetailOverlay invoiceId={facturaId} onClose={() => set({ factura: null })} />
    </PageShell>
  );
}
