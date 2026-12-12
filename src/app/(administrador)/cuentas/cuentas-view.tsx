"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { MobileHeader } from "@/components/layout/mobile-header";
import { DesktopTopbar } from "@/components/layout/desktop-topbar";
import { Segmented } from "@/components/shared/segmented";
import { StatCard } from "@/components/shared/stat-card";
import { Money } from "@/components/shared/money";
import { InvoiceCard } from "@/components/features/invoices/invoice-card";
import { InvoiceRow } from "@/components/features/invoices/invoice-row";
import { InvoiceDetailOverlay } from "@/components/features/invoices/invoice-detail-overlay";
import { showActionToast } from "@/components/layout/action-toast";
import { useExcavalStore } from "@/lib/excaval/store";
import { computeMonth, porCobrar, vencidas } from "@/lib/excaval/aggregates";
import { monthKey, monthName, monthYearLabel, today } from "@/lib/excaval/dates";
import { formatMoney } from "@/lib/excaval/money";
import { useInvoiceViews } from "@/lib/excaval/use-views";

type Filter = "todas" | "pagadas" | "pendientes";

function buildHref(base: string, params: URLSearchParams) {
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}

export function CuentasView() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const filter = ((searchParams.get("filter") as Filter) || "todas") as Filter;
  const facturaId = searchParams.get("factura");

  const rawInvoices = useExcavalStore((s) => s.invoices);
  const expenses = useExcavalStore((s) => s.expenses);
  const invoices = useInvoiceViews();
  const clients = useExcavalStore((s) => s.clients);
  const payments = useExcavalStore((s) => s.payments);
  const markInvoicePaid = useExcavalStore((s) => s.markInvoicePaid);
  const undoPayment = useExcavalStore((s) => s.undoPayment);
  const addAbono = useExcavalStore((s) => s.addAbono);

  function clientName(clientId: string): string {
    return clients.find((c) => c.id === clientId)?.name ?? clientId;
  }

  function setFilter(next: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (next === "todas") params.delete("filter");
    else params.set("filter", next);
    router.push(buildHref("/cuentas", params));
  }

  function invoiceHref(id: string): string {
    const params = new URLSearchParams(searchParams.toString());
    params.set("factura", id);
    return buildHref("/cuentas", params);
  }

  function closeDetail() {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("factura");
    router.push(buildHref("/cuentas", params));
  }

  function handleMarkPaid(id: string) {
    const payment = markInvoicePaid(id);
    if (!payment) return;
    showActionToast(
      `Pago de ${formatMoney(payment.amount)} anotado. La factura ${id} quedó pagada.`,
      () => undoPayment(payment.id)
    );
    if (facturaId === id) closeDetail();
  }

  const counts = {
    todas: invoices.length,
    pagadas: invoices.filter((i) => i.status === "PAID").length,
    pendientes: invoices.filter((i) => i.status !== "PAID").length,
  };

  const filtered = invoices.filter((inv) => {
    if (filter === "pagadas") return inv.status === "PAID";
    if (filter === "pendientes") return inv.status !== "PAID";
    return true;
  });

  const hoy = today();
  const mes = computeMonth(monthKey(hoy), rawInvoices, payments, expenses);
  const mesNombre = monthName(monthKey(hoy));
  const pendienteTotal = porCobrar(invoices);
  const vencidasCount = vencidas(invoices);

  function handleAddAbono(id: string, amount: number, note?: string) {
    const payment = addAbono(id, amount, note);
    if (!payment) {
      showActionToast("No se pudo anotar el abono: revisa que el monto no supere lo que falta.");
      return;
    }
    showActionToast(`Abono de ${formatMoney(payment.amount)} anotado. Saldo actualizado.`);
  }

  const segmentedOptions = [
    { value: "todas", label: "Todas", count: counts.todas },
    { value: "pagadas", label: "Pagadas", count: counts.pagadas },
    { value: "pendientes", label: "Por cobrar", count: counts.pendientes },
  ];

  const selectedInvoice = facturaId
    ? invoices.find((i) => i.id === facturaId) ?? null
    : null;
  const selectedClient = selectedInvoice
    ? clients.find((c) => c.id === selectedInvoice.clientId) ?? null
    : null;

  return (
    <>
      {/* ---------- MÓVIL ---------- */}
      <div className="lg:hidden">
        <MobileHeader title="Cuentas" meta={`${invoices.length} facturas`} />

        <main className="flex flex-col gap-4 px-4 pt-4 pb-[110px]">
          {/* Lo primero que se pregunta: ¿cuánto me deben? */}
          <div className="border border-ink bg-accent-100 p-4">
            <div className="text-label font-semibold text-accent-ink">Me deben</div>
            <div className="tabular mt-1 font-heading text-hero font-bold text-ink">
              <Money value={pendienteTotal} />
            </div>
            <div className="mt-1 text-meta text-accent-ink">
              {counts.pendientes} facturas · {vencidasCount} vencida
              {vencidasCount === 1 ? "" : "s"}
            </div>
          </div>
          <StatCard
            label={`Cobrado en ${mesNombre}`}
            labelClassName="text-status-working-text"
            value={<Money value={mes.entro} />}
          />

          <Segmented
            label="Filtrar facturas"
            value={filter}
            onChange={setFilter}
            options={segmentedOptions}
          />

          <div className="flex flex-col gap-3">
            {filtered.map((inv) => (
              <InvoiceCard
                key={inv.id}
                invoice={inv}
                clientName={clientName(inv.clientId)}
                href={invoiceHref(inv.id)}
              />
            ))}
          </div>
        </main>
      </div>

      {/* ---------- ESCRITORIO ---------- */}
      <div className="hidden lg:flex lg:flex-1 lg:flex-col">
        <DesktopTopbar title={`Cuentas · ${monthYearLabel(monthKey(hoy))}`} />

        <main className="flex-1 overflow-y-auto px-6 py-5 pb-8">
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-3 gap-3.5">
              <StatCard label={`Facturado en ${mesNombre}`} value={<Money value={mes.facturado} />} />
              <StatCard
                label={`Cobrado en ${mesNombre}`}
                labelClassName="text-status-working-text"
                value={<Money value={mes.entro} />}
              />
              <div className="border border-ink bg-accent-100 p-4">
                <div className="text-label font-semibold text-accent-ink">Me deben</div>
                <div className="tabular mt-1.5 font-heading text-title font-bold text-ink">
                  <Money value={pendienteTotal} />
                </div>
                <div className="mt-1 text-meta text-accent-ink">
                  {counts.pendientes} facturas · {vencidasCount} vencida
                  {vencidasCount === 1 ? "" : "s"}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Segmented
                label="Filtrar facturas"
                size="desktop"
                value={filter}
                onChange={setFilter}
                options={segmentedOptions}
                className="shrink-0"
              />
              <span className="h-px flex-1 bg-divider" />

            </div>

            <div className="border border-divider">
              {filtered.map((inv) => (
                <InvoiceRow
                  key={inv.id}
                  invoice={inv}
                  clientName={clientName(inv.clientId)}
                  detailHref={invoiceHref(inv.id)}
                  onMarkPaid={handleMarkPaid}
                />
              ))}
            </div>
          </div>
        </main>
      </div>

      <InvoiceDetailOverlay
        invoice={selectedInvoice}
        client={selectedClient}
        payments={payments}
        open={!!selectedInvoice}
        onOpenChange={(open) => {
          if (!open) closeDetail();
        }}
        onMarkPaid={handleMarkPaid}
        onAddAbono={handleAddAbono}
      />
    </>
  );
}
