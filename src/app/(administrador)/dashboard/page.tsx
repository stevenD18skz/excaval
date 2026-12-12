"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ChevronRight,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Blueprint } from "@/components/shared/blueprint";
import { Plate } from "@/components/shared/plate";
import { Money } from "@/components/shared/money";
import { SectionLabel } from "@/components/shared/section-label";
import { StatCard } from "@/components/shared/stat-card";
import { TrafficLight } from "@/components/shared/traffic-light";
import { MachinePhoto } from "@/components/features/machines/machine-photo";
import { BalanceChart } from "@/components/features/dashboard/balance-chart";
import { MachineProfitChart } from "@/components/features/dashboard/machine-profit-chart";
import { ExpenseBreakdown } from "@/components/features/expenses/expense-breakdown";
import { MobileHeader } from "@/components/layout/mobile-header";
import { DesktopTopbar } from "@/components/layout/desktop-topbar";
import { showActionToast } from "@/components/layout/action-toast";
import {
  StatusBadge,
  machineStatusLabel,
  machineStatusTone,
} from "@/components/shared/status-badge";
import { useExcavalStore } from "@/lib/excaval/store";
import {
  computeMonth,
  expenseBreakdown,
  fleetCounts,
  machineFinancials,
  monthHistory,
  porCobrar,
  vencidas,
} from "@/lib/excaval/aggregates";
import {
  capitalize,
  formatShortDate,
  monthKey,
  monthName,
  monthYearLabel,
  today,
} from "@/lib/excaval/dates";
import { useInvoiceViews } from "@/lib/excaval/use-views";
import { EXPENSE_CAT_META } from "@/lib/excaval/types";
import type { MachineStatus } from "@/lib/excaval/types";
import { formatMoney } from "@/lib/excaval/money";
import { cn } from "@/lib/utils";

const STATUS_BORDER_VAR: Record<MachineStatus, string> = {
  WORKING: "var(--status-working)",
  AVAILABLE: "var(--status-available)",
  MAINTENANCE: "var(--status-maintenance)",
};

const STATUS_TINT_VAR: Record<MachineStatus, string> = {
  WORKING: "var(--status-working-bg)",
  AVAILABLE: "var(--status-available-bg)",
  MAINTENANCE: "var(--status-maintenance-bg)",
};

const FLEET_STATUS_ORDER: MachineStatus[] = ["WORKING", "AVAILABLE", "MAINTENANCE"];

export default function DashboardPage() {
  const rawInvoices = useExcavalStore((s) => s.invoices);
  const invoices = useInvoiceViews();
  const expenses = useExcavalStore((s) => s.expenses);
  const machines = useExcavalStore((s) => s.machines);
  const clients = useExcavalStore((s) => s.clients);
  const payments = useExcavalStore((s) => s.payments);
  const markInvoicePaid = useExcavalStore((s) => s.markInvoicePaid);
  const undoPayment = useExcavalStore((s) => s.undoPayment);

  function clientName(clientId: string): string {
    return clients.find((c) => c.id === clientId)?.name ?? clientId;
  }

  function handleMarkPaid(id: string) {
    const payment = markInvoicePaid(id);
    if (!payment) return;
    showActionToast(
      `Pago de ${formatMoney(payment.amount)} anotado. La factura ${id} quedó pagada.`,
      () => undoPayment(payment.id)
    );
  }

  const hoy = today();
  const mesKey = monthKey(hoy);
  const mesNombre = monthName(mesKey);
  // Base caja: lo que entró (abonos y pagos recibidos) menos lo que salió (gastos), solo este mes (D-005).
  const mes = computeMonth(mesKey, rawInvoices, payments, expenses);
  const history = monthHistory(hoy, 6, payments, expenses);
  const breakdown = expenseBreakdown(mes.expenses);
  const fleet = fleetCounts(machines);
  const machineFin = machineFinancials(machines, rawInvoices, expenses);

  const pendingInvoices = invoices
    .filter((i) => i.status !== "PAID")
    .sort((a, b) => a.dueOn.localeCompare(b.dueOn));
  const pendingCount = pendingInvoices.length;
  const pendienteTotal = porCobrar(invoices);
  const vencidasCount = vencidas(invoices);

  const Mes = capitalize(mesNombre);
  const balanceLabel =
    mes.entro === 0 && mes.salio === 0
      ? `${Mes}: todavía no hay movimientos`
      : mes.balance > 0
        ? `${Mes}: entró más de lo que salió`
        : mes.balance < 0
          ? `${Mes}: salió más de lo que entró`
          : `${Mes}: entró lo mismo que salió`;
  const balanceSign = mes.balance > 0 ? "+" : mes.balance < 0 ? "−" : "";

  const invoiceById = new Map(invoices.map((i) => [i.id, i]));
  const movements = [
    ...payments.map((p) => {
      const inv = invoiceById.get(p.invoiceId);
      return {
        kind: "income" as const,
        id: p.id,
        title: inv ? clientName(inv.clientId) : p.invoiceId,
        sub: `Pago recibido · ${formatShortDate(p.date)}`,
        amount: p.amount,
        date: p.date,
        href: `/cuentas?factura=${p.invoiceId}`,
      };
    }),
    ...expenses.map((exp) => ({
      kind: "expense" as const,
      id: exp.id,
      title: exp.desc,
      sub: `${EXPENSE_CAT_META[exp.cat].label} · ${formatShortDate(exp.date)}`,
      amount: exp.amount,
      date: exp.date,
      cat: exp.cat,
      href: `/salidas?cat=${exp.cat}`,
    })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 4);

  return (
    <>
      {/* ---------- MÓVIL ---------- */}
      <div className="lg:hidden">
        <MobileHeader title="Resumen" meta={monthYearLabel(mesKey).toUpperCase()} />

        <main className="flex flex-col gap-4 px-3.5 pt-4 pb-[110px]">
          {/* Hero: balance del mes (D-005) */}
          <Blueprint tone="dark" className="bg-ink p-4 pb-3.5 text-paper">
            <p className="text-[15px] font-semibold text-accent-500">{balanceLabel}</p>
            <div className="tabular font-heading mt-1 text-[46px] leading-[1.02] font-semibold text-paper">
              {balanceSign}
              <Money value={Math.abs(mes.balance)} className="text-paper" />
            </div>
            <p className="mt-2 text-[13px] leading-snug text-text-on-dark">
              Es lo que entró menos lo que salió en {mesNombre}. No es la plata que hay en el banco.
            </p>
          </Blueprint>

          {/* KPIs ingresos / egresos */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="border border-divider p-[11px_12px]">
              <div className="flex items-center gap-1.5 font-heading text-[10px] font-semibold tracking-[.14em] text-status-working uppercase">
                <TrendingUp className="h-[13px] w-[13px]" strokeWidth={1.6} />
                Entró
              </div>
              <div className="tabular font-heading mt-1.5 text-2xl font-semibold text-ink">
                <Money value={mes.entro} />
              </div>
              <div className="mt-1 text-[11px] text-text-3">
                {mes.pagosRecibidos} pagos recibidos
              </div>
            </div>
            <div className="border border-divider p-[11px_12px]">
              <div className="flex items-center gap-1.5 font-heading text-[10px] font-semibold tracking-[.14em] text-status-maintenance uppercase">
                <TrendingDown className="h-[13px] w-[13px]" strokeWidth={1.6} />
                Salió
              </div>
              <div className="tabular font-heading mt-1.5 text-2xl font-semibold text-ink">
                <Money value={mes.salio} />
              </div>
              <div className="mt-1 text-[11px] text-text-3">
                {mes.gastos} gastos y sueldos
              </div>
            </div>
          </div>

          {/* Alerta de cobro */}
          {pendingCount > 0 ? (
            <Link
              href="/cuentas?filter=pendientes"
              className="flex items-center gap-3 border border-ink border-l-[6px] border-l-accent-500 bg-accent-100 p-3"
            >
              <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center bg-ink">
                <AlertTriangle className="h-[19px] w-[19px] text-accent-500" strokeWidth={1.6} />
              </span>
              <span className="flex-1">
                <span className="block font-heading text-[17px] font-semibold text-ink">
                  {pendingCount} facturas por cobrar
                </span>
                <span className="tabular mt-0.5 block text-xs text-accent-ink">
                  Te deben {formatMoney(pendienteTotal)} · {vencidasCount} vencida
                  {vencidasCount === 1 ? "" : "s"}
                </span>
              </span>
              <ChevronRight className="h-[18px] w-[18px] shrink-0 text-ink" strokeWidth={1.6} />
            </Link>
          ) : null}

          {/* Gráfico de balance */}
          <Blueprint className="border border-divider p-[14px_12px_12px]">
            <BalanceChart months={history} height={126} gap={9} />
          </Blueprint>

          {/* Desglose de egresos */}
          <div className="border border-divider p-[13px_12px]">
            <SectionLabel>A dónde se fue el dinero</SectionLabel>
            <ExpenseBreakdown items={breakdown} barHeight={9} className="mt-3" />
          </div>

          {/* Semáforo de la flota */}
          <section>
            <SectionLabel
              trailing={
                <Link
                  href="/maquinas"
                  className="font-heading text-xs font-semibold tracking-[.08em] text-accent-700 uppercase"
                >
                  Ver flota
                </Link>
              }
            >
              Semáforo de la flota
            </SectionLabel>
            <div className="mt-3 grid grid-cols-3 gap-2.5">
              {FLEET_STATUS_ORDER.map((status) => (
                <Link
                  key={status}
                  href={`/maquinas?mfilter=${status}`}
                  className="border-t-4 p-[10px_9px_9px]"
                  style={{ borderTopColor: STATUS_BORDER_VAR[status] }}
                >
                  <span
                    className="inline-block h-[9px] w-[9px] rounded-full"
                    style={{
                      backgroundColor: STATUS_BORDER_VAR[status],
                      boxShadow: `0 0 0 2px ${STATUS_TINT_VAR[status]}`,
                    }}
                  />
                  <div className="tabular font-heading mt-1.5 text-[22px] font-semibold text-ink">
                    {fleet[status]}
                  </div>
                  <div className="font-heading text-[10.5px] font-semibold text-text-3 uppercase">
                    {machineStatusLabel(status)}
                  </div>
                </Link>
              ))}
            </div>
          </section>

          {/* Rendimiento por máquina */}
          <div className="border border-divider p-[13px_12px]">
            <MachineProfitChart data={machineFin} barHeight={8} />
          </div>

          {/* Últimos movimientos */}
          <section>
            <SectionLabel>Últimos movimientos</SectionLabel>
            <div className="mt-3 flex flex-col gap-2">
              {movements.map((m) => (
                <Link
                  key={m.id}
                  href={m.href}
                  className="flex items-center gap-3 border border-divider p-2.5"
                >
                  <Plate variant={m.kind === "income" ? "accent" : "dark"} className="h-8 w-[38px]">
                    {m.kind === "income" ? "PAG" : EXPENSE_CAT_META[m.cat].code}
                  </Plate>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-heading text-[15.5px] font-semibold text-ink">
                      {m.title}
                    </span>
                    <span className="block truncate text-[11px] text-text-3">{m.sub}</span>
                  </span>
                  <span
                    className={cn(
                      "tabular font-heading shrink-0 text-[15px] font-semibold",
                      m.kind === "income" ? "text-status-working-text" : "text-ink"
                    )}
                  >
                    <Money value={m.amount} sign={m.kind === "expense" ? "negative" : "none"} />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </main>
      </div>

      {/* ---------- ESCRITORIO ---------- */}
      <div className="hidden lg:flex lg:flex-1 lg:flex-col">
        <DesktopTopbar title={`Resumen · ${monthYearLabel(mesKey)}`} />

        <main className="flex-1 overflow-y-auto px-[22px] py-[18px] pb-[26px]">
          <div className="flex flex-col gap-4">
            {/* Fila de KPIs */}
            <div className="grid grid-cols-[1.25fr_1fr_1fr] gap-3.5">
              <Blueprint tone="dark" className="bg-ink p-4 text-paper">
                <p className="text-[15px] font-semibold text-accent-500">{balanceLabel}</p>
                <div className="tabular font-heading mt-1 text-[44px] leading-[1.05] font-semibold text-paper">
                  {balanceSign}
                  <Money value={Math.abs(mes.balance)} className="text-paper" />
                </div>
                <p className="mt-2 text-[13px] leading-snug text-text-on-dark">
                  Entró menos salió en {mesNombre}. No es la plata en el banco.
                </p>
              </Blueprint>

              <StatCard
                label={`Entró en ${mesNombre}`}
                labelClassName="text-status-working"
                value={<Money value={mes.entro} />}
                sub={`${mes.pagosRecibidos} pagos recibidos · facturado ${formatMoney(mes.facturado)}`}
              />
              <StatCard
                label={`Salió en ${mesNombre}`}
                labelClassName="text-status-maintenance"
                value={<Money value={mes.salio} />}
                sub={`Nómina ${formatMoney(mes.nomina)} · ${mes.gastos} gastos y sueldos`}
              />
            </div>

            {/* Fila de gráficos */}
            <div className="grid grid-cols-[1.6fr_1fr] gap-3.5">
              <Blueprint className="border border-divider p-4">
                <BalanceChart months={history} height={186} gap={16} showNetDelta />
              </Blueprint>
              <div className="border border-divider p-4">
                <SectionLabel>A dónde se fue el dinero</SectionLabel>
                <ExpenseBreakdown items={breakdown} barHeight={10} className="mt-3" />
              </div>
            </div>

            {/* Semáforo de la flota */}
            <section>
              <SectionLabel
                trailing={
                  <span className="text-[11px] text-text-3">
                    {fleet.WORKING} trabajando · {fleet.AVAILABLE} disponibles · {fleet.MAINTENANCE} en mantenimiento
                  </span>
                }
              >
                Semáforo de la flota
              </SectionLabel>
              <div className="mt-3 grid grid-cols-4 gap-3">
                {machines.map((m) => (
                  <Link
                    key={m.code}
                    href={`/maquinas?mfilter=${m.status}`}
                    className="flex gap-2.5 border-t-4 p-3"
                    style={{ borderTopColor: STATUS_BORDER_VAR[m.status] }}
                  >
                    <MachinePhoto src={m.photo} alt={m.name} className="h-11 w-11" />
                    <TrafficLight status={m.status} dotSize={10} variant="light" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <Plate variant="dark" className="h-[18px] px-1 text-[10px]">
                          {m.code}
                        </Plate>
                        <StatusBadge tone={machineStatusTone(m.status)} className="text-[10px]">
                          {machineStatusLabel(m.status)}
                        </StatusBadge>
                      </span>
                      <span className="mt-1 block truncate font-heading text-[13.5px] font-semibold text-ink">
                        {m.name}
                      </span>
                      <span className="block truncate text-[11px] text-text-3">
                        {m.location}
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            </section>

            {/* Rendimiento por máquina */}
            <div className="border border-divider p-4">
              <MachineProfitChart data={machineFin} />
            </div>

            {/* Facturas por cobrar */}
            <section className="border border-divider">
              <div className="flex items-center justify-between border-b border-divider p-3.5">
                <SectionLabel className="flex-1">Facturas por cobrar</SectionLabel>
                <span className="tabular ml-3 shrink-0 font-heading text-sm font-semibold text-ink">
                  Te deben {formatMoney(pendienteTotal)}
                </span>
              </div>
              {pendingInvoices.length > 0 ? (
                <div className="flex flex-col">
                  {pendingInvoices.map((inv) => (
                    <div
                      key={inv.id}
                      className="flex items-center gap-4 border-b border-divider p-[13px_15px] last:border-b-0"
                      style={{
                        borderLeft: `5px solid ${
                          inv.overdue
                            ? "var(--status-maintenance)"
                            : "var(--status-available)"
                        }`,
                      }}
                    >
                      <Plate variant="dark" className="h-8 shrink-0 px-1.5">
                        {inv.id}
                      </Plate>
                      <span className="min-w-0 flex-1">
                        <span className="block font-heading text-[17px] font-semibold text-ink">
                          {clientName(inv.clientId)}
                        </span>
                        <span className="block truncate text-[12.5px] text-text-2">
                          {inv.concept}
                        </span>
                        {inv.status === "PARTIAL" ? (
                          <span className="block text-[11px] text-accent-ink">
                            Abonó {formatMoney(inv.paidAmount)} de {formatMoney(inv.amount)}
                          </span>
                        ) : null}
                      </span>
                      <span
                        className={cn(
                          "w-[120px] shrink-0 text-right text-[12.5px]",
                          inv.overdue ? "text-status-maintenance" : "text-text-3"
                        )}
                      >
                        {inv.dueLabel}
                      </span>
                      <span className="tabular font-heading w-[140px] shrink-0 text-right text-xl font-semibold text-ink">
                        <Money value={inv.remaining} />
                      </span>
                      <Button
                        type="button"
                        className="min-h-10 shrink-0"
                        onClick={() => handleMarkPaid(inv.id)}
                      >
                        Ya pagó todo
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="m-3.5 border border-dashed border-[rgba(20,20,20,.3)] p-6 text-center">
                  <p className="font-heading text-sm font-semibold text-ink">Todo cobrado</p>
                  <p className="mt-1 text-[12.5px] text-text-3">
                    Ningún cliente tiene saldo pendiente.
                  </p>
                </div>
              )}
            </section>
          </div>
        </main>
      </div>
    </>
  );
}
