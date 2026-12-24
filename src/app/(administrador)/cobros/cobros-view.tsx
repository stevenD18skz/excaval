"use client";

import { PageShell } from "@/components/layout/page-shell";
import { Sign } from "@/components/layout/sign";
import { Segmented } from "@/components/shared/segmented";
import { FilterChip } from "@/components/shared/filter-chip";
import { CollapsibleGroup, ListGroup } from "@/components/shared/list";
import { EmptyState } from "@/components/shared/empty-state";
import { ClientList } from "@/components/features/clients/client-list";
import { InvoiceRow } from "@/components/features/invoices/invoice-row";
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
};

const suma = (list: InvoiceView[]) => formatMoney(porCobrar(list));

/** Cobros (D-009, D-044): quién debe, agrupado por urgencia. El detalle y las acciones, al tocar la fila. */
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
  const filtradas =
    filtro === "vencidas" ? vencidas : filtro === "pronto" ? semana : filtro === "abono" ? pendientes.filter((i) => i.paidAmount > 0) : null;

  const cobradas = invoices
    .filter((i) => i.status === "PAID")
    .filter((i) => periodo === "todas" || (i.paidOn && monthKey(i.paidOn) === (periodo === "anterior" ? shiftMonth(mesKey, -1) : mesKey)))
    .sort((a, b) => (b.paidOn ?? "").localeCompare(a.paidOn ?? ""));

  const row = (inv: InvoiceView, i?: number) => (
    <InvoiceRow
      key={inv.id}
      invoice={inv}
      clientName={clientName.get(inv.clientId) ?? "Cliente"}
      href={href({ factura: inv.id })}
      collect={i === undefined || !actions.canWrite ? undefined : i === 0 ? "primary" : "secondary"}
    />
  );

  return (
    <PageShell
      title="Cobros"
      sign={
        <Sign
          label="Te deben"
          value={suma(pendientes)}
          sub={
            pendientes.length === 0
              ? "Ningún cliente tiene saldo"
              : `${plural(pendientes.length, "factura", "facturas")}, ${vencidas.length ? plural(vencidas.length, "vencida", "vencidas") : "ninguna vencida"}`
          }
          rows={[{ label: `Cobrado en ${monthName(mesKey)}`, value: formatMoney(mes.entro) }]}
        />
      }
    >
      <Segmented
        label="Sección de cobros"
        value={tab}
        onChange={(v) => set({ tab: v === "por-cobrar" ? null : v, f: null, p: null })}
        options={[
          { value: "por-cobrar", label: "Por cobrar" },
          { value: "cobradas", label: "Cobradas" },
          { value: "clientes", label: "Clientes" },
        ]}
        className="lg:w-[520px]"
      />

      {tab === "clientes" ? (
        <ClientList hrefFor={(id) => `/clientes?cliente=${id}`} />
      ) : tab === "cobradas" ? (
        <>
          <Segmented
            label="Periodo"
            value={periodo}
            onChange={(v) => set({ p: v === "mes" ? null : v })}
            options={[
              { value: "mes", label: "Este mes" },
              { value: "anterior", label: "Mes anterior" },
              { value: "todas", label: "Todas" },
            ]}
            className="lg:w-[520px]"
          />
          {cobradas.length > 0 ? (
            <ListGroup title="Pagadas" meta={formatMoney(cobradas.reduce((a, i) => a + i.amount, 0))}>
              {cobradas.map((i) => row(i))}
            </ListGroup>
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
          <FilterChip label={FILTRO_LABEL[filtro!]} onClear={() => set({ f: null })} />
          {filtradas.length > 0 ? (
            <ListGroup title={FILTRO_LABEL[filtro!]} meta={suma(filtradas)}>
              {filtradas.map((i, n) => row(i, i.overdue ? n : undefined))}
            </ListGroup>
          ) : (
            <EmptyState title="No hay facturas así ahora" text="Quita el filtro para ver todo lo que te deben." action={{ label: "Ver todas", onClick: () => set({ f: null }) }} />
          )}
        </>
      ) : (
        <>
          {vencidas.length > 0 ? (
            <ListGroup title="Vencidas" meta={suma(vencidas)} tone="danger">
              {vencidas.map(row)}
            </ListGroup>
          ) : null}
          {semana.length > 0 ? (
            <ListGroup title="Esta semana" meta={suma(semana)}>
              {semana.map((i) => row(i))}
            </ListGroup>
          ) : null}
          <CollapsibleGroup title="Más adelante" meta={suma(despues)} items={despues.map((i) => row(i))} />
        </>
      )}

      <InvoiceDetailOverlay invoiceId={facturaId} onClose={() => set({ factura: null })} />
    </PageShell>
  );
}
