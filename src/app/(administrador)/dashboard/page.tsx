"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown, ChevronRight, ClipboardCheck, PartyPopper, TrendingDown, TrendingUp, XCircle } from "lucide-react";
import { Blueprint } from "@/components/shared/blueprint";
import { Plate } from "@/components/shared/plate";
import { CategoryIcon } from "@/components/shared/category-icon";
import { Money } from "@/components/shared/money";
import { SectionLabel } from "@/components/shared/section-label";
import { Button } from "@/components/ui/button";
import { BalanceChart } from "@/components/features/dashboard/balance-chart";
import { MachineProfitChart } from "@/components/features/dashboard/machine-profit-chart";
import { ExpenseBreakdown } from "@/components/features/expenses/expense-breakdown";
import { MobileHeader } from "@/components/layout/mobile-header";
import { DesktopTopbar } from "@/components/layout/desktop-topbar";
import { machineStatusIcon, machineStatusLabel } from "@/components/shared/status-badge";
import { AvisoItem } from "@/components/features/anotar/aviso-item";
import { usePanel } from "@/components/features/anotar/panel-context";
import { SetupCard } from "@/components/features/avisos/push-settings";
import { useExcavalData } from "@/lib/excaval/data-context";
import type { AppRole } from "@/lib/excaval/data";
import {
  computeMonth,
  expenseBreakdown,
  fleetCounts,
  machineFinancials,
  monthHistory,
  porCobrar,
  vencidas,
} from "@/lib/excaval/aggregates";
import { topAvisos } from "@/lib/excaval/avisos";
import { addDays, capitalize, daysBetween, formatShortDate, monthKey, monthName, monthYearLabel, today } from "@/lib/excaval/dates";
import { useAvisos, useInvoiceViews } from "@/lib/excaval/use-views";
import { EXPENSE_CAT_META, type MachineStatus } from "@/lib/excaval/types";
import { formatMoney } from "@/lib/excaval/money";
import { cn } from "@/lib/utils";

const STATUS_BORDER_VAR: Record<MachineStatus, string> = {
  WORKING: "var(--status-working)",
  AVAILABLE: "var(--status-available)",
  MAINTENANCE: "var(--status-maintenance)",
};
const FLEET_STATUS_ORDER: MachineStatus[] = ["WORKING", "AVAILABLE", "MAINTENANCE"];

/**
 * Inicio (DISENO §10, agy Fase 3 §2): ¿qué tengo que atender ya? → ¿cómo va el
 * mes? → ¿dónde están mis máquinas? → alertas → resumen y gráficas.
 */
export default function DashboardPage() {
  const me = useExcavalData((d) => d.me);
  const rawInvoices = useExcavalData((d) => d.invoices);
  const expenses = useExcavalData((d) => d.expenses);
  const machines = useExcavalData((d) => d.machines);
  const clients = useExcavalData((d) => d.clients);
  const payments = useExcavalData((d) => d.payments);
  const payables = useExcavalData((d) => d.payables);
  const reviews = useExcavalData((d) => d.reviews);
  const maintenance = useExcavalData((d) => d.maintenanceRecords);
  const invoices = useInvoiceViews();
  const avisos = useAvisos();
  const { open } = usePanel();
  const [resumenAbierto, setResumenAbierto] = useState(false);

  const hoy = today();
  const mesKey = monthKey(hoy);
  const mesNombre = monthName(mesKey);
  const Mes = capitalize(mesNombre);
  const mes = computeMonth(mesKey, rawInvoices, payments, expenses);
  const history = monthHistory(hoy, 6, payments, expenses);
  const breakdown = expenseBreakdown(mes.expenses);
  const fleet = fleetCounts(machines);
  const machineFin = machineFinancials(machines, rawInvoices, expenses);

  const deboTotal = payables.reduce((a, p) => a + p.remaining, 0);
  const deboVencidos = payables.filter((p) => p.dueOn < hoy).length;
  const deboSemana = payables.filter((p) => p.dueOn >= hoy && p.dueOn <= addDays(hoy, 7)).length;
  const meDeben = porCobrar(invoices);
  const meDebenVencidas = vencidas(invoices);
  const porAprobar = payables.filter((p) => p.awaitingApproval);
  const misEsperando = porAprobar.filter((p) => p.createdByMe).length;
  const misRechazos = useExcavalData((d) => d.rejections).length;
  const top = topAvisos(avisos, hoy);

  const balanceLabel =
    mes.entro === 0 && mes.salio === 0
      ? `${Mes}: todavía no hay movimientos`
      : mes.balance > 0
        ? `${Mes}: entró más de lo que salió`
        : mes.balance < 0
          ? `${Mes}: salió más de lo que entró`
          : `${Mes}: entró lo mismo que salió`;
  const balanceSign = mes.balance > 0 ? "+ " : mes.balance < 0 ? "− " : "";

  // Máquinas con alerta: gastan más de lo que facturan, o llevan más días en taller de lo estimado.
  const alertas = machines.flatMap((m) => {
    const fin = machineFin.find((f) => f.code === m.code);
    const out: { code: string; name: string; reason: string; plata: boolean }[] = [];
    if (fin && fin.egresos > fin.ingresos && fin.egresos > 0) {
      out.push({ code: m.code, name: m.name, reason: `Gastó ${formatMoney(fin.egresos - fin.ingresos)} más de lo que facturó`, plata: true });
    }
    const parada = maintenance.find((r) => r.machineCode === m.code && r.status === "EN_CURSO");
    if (parada) {
      const dias = daysBetween(parada.startDate, hoy);
      if (dias > parada.estimatedDays) {
        out.push({ code: m.code, name: m.name, reason: `Lleva ${dias} días en taller (se estimaron ${parada.estimatedDays})`, plata: false });
      }
    }
    return out;
  });

  const clientName = new Map(clients.map((c) => [c.id, c.name]));
  const movements = [
    ...payments.map((p) => {
      const inv = rawInvoices.find((i) => i.id === p.invoiceId);
      return {
        kind: "income" as const,
        id: p.id,
        title: inv ? (clientName.get(inv.clientId) ?? "Cliente") : "Pago",
        sub: `Pago recibido · ${formatShortDate(p.date)}`,
        amount: p.amount,
        date: p.date,
        cat: undefined,
        href: `/cobros?factura=${p.invoiceId}`,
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
      href: `/pagos?tab=gastos`,
    })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 4);

  // ── Bloques ──────────────────────────────────────────────────────────

  const resumenTarjetas = (
    <div className="grid grid-cols-2 gap-3">
      <Link href="/pagos" className="flex flex-col border border-ink p-3 hover:bg-surface">
        <span className="text-label font-semibold text-text-2">Debo pagar</span>
        <span className="tabular mt-1 font-heading text-figure font-bold text-ink">
          <Money value={deboTotal} />
        </span>
        <span className={cn("text-meta", deboVencidos ? "font-semibold text-status-maintenance-text" : "text-text-2")}>
          {deboVencidos ? `${deboVencidos} vencido${deboVencidos === 1 ? "" : "s"}` : `${deboSemana} esta semana`}
        </span>
      </Link>
      <Link href="/cobros" className="flex flex-col border border-ink bg-accent-100 p-3 hover:bg-accent-200">
        <span className="text-label font-semibold text-accent-ink">Me deben</span>
        <span className="tabular mt-1 font-heading text-figure font-bold text-ink">
          <Money value={meDeben} />
        </span>
        <span className={cn("text-meta", meDebenVencidas ? "font-semibold text-status-maintenance-text" : "text-accent-ink")}>
          {meDebenVencidas ? `${meDebenVencidas} vencida${meDebenVencidas === 1 ? "" : "s"}` : "Al día"}
        </span>
      </Link>
    </div>
  );

  const paraAtender =
    me.role === "accountant" ? null : (
      <section aria-labelledby="para-atender" className="flex flex-col gap-3">
        <SectionLabel as="h2">
          <span id="para-atender">Para atender</span>
        </SectionLabel>
        {resumenTarjetas}

        {me.role === "owner" && porAprobar.length + reviews.length > 0 ? (
          <button
            type="button"
            onClick={() => open({ kind: "aprobaciones" })}
            className="flex min-h-14 w-full items-center gap-3 border-2 border-ink bg-status-available-bg px-4 py-3 text-left"
          >
            <ClipboardCheck aria-hidden className="h-6 w-6 shrink-0" />
            <span className="flex-1">
              <span className="block text-body font-semibold text-ink">
                {porAprobar.length + reviews.length === 1 ? "1 pago espera" : `${porAprobar.length + reviews.length} pagos esperan`} tu visto bueno
              </span>
              <span className="block text-meta text-text-2">
                {porAprobar.length} por aprobar · {reviews.length} por revisar
              </span>
            </span>
            <span className="text-meta font-semibold underline underline-offset-4">Revisar</span>
          </button>
        ) : null}

        {me.role === "secretary" && misRechazos > 0 ? (
          <Link
            href="/pagos"
            className="flex min-h-12 items-center gap-2 border-2 border-status-maintenance bg-status-maintenance-bg px-3 py-2 text-body font-semibold text-status-maintenance-text"
          >
            <XCircle aria-hidden className="h-5 w-5 shrink-0" />
            {misRechazos} pago{misRechazos === 1 ? "" : "s"} no aprobado{misRechazos === 1 ? "" : "s"}: mira el motivo
          </Link>
        ) : null}

        {me.role === "secretary" && misEsperando > 0 ? (
          <Link href="/pagos?f=aprobacion" className="flex min-h-12 items-center gap-2 border border-status-available-border bg-status-available-bg px-3 py-2 text-body text-ink">
            <ClipboardCheck aria-hidden className="h-5 w-5" />
            {misEsperando} pago{misEsperando === 1 ? "" : "s"} tuyo{misEsperando === 1 ? "" : "s"} esperan aprobación de un socio
          </Link>
        ) : null}

        {top.length === 0 ? (
          <div className="flex items-center gap-3 border border-status-working bg-status-working-bg p-3">
            <PartyPopper aria-hidden className="h-6 w-6 text-status-working-text" />
            <span>
              <span className="block text-body font-semibold text-status-working-text">Todo al día</span>
              <span className="block text-meta text-ink">No hay cobros ni pagos vencidos ni para los próximos 3 días.</span>
            </span>
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {top.map((a) => (
              <AvisoItem key={a.key} aviso={a} />
            ))}
          </ul>
        )}
        {avisos.length > top.length ? (
          <Button type="button" variant="outline" onClick={() => open({ kind: "avisos" })}>
            Ver los {avisos.length} avisos
          </Button>
        ) : null}
      </section>
    );

  const balance = (
    <Blueprint tone="dark" className="bg-ink p-4 pb-3.5 text-paper">
      <p className="text-body font-semibold text-accent-500">{balanceLabel}</p>
      <div className="tabular mt-1 font-heading text-hero font-bold text-paper">
        {balanceSign}
        <Money value={Math.abs(mes.balance)} className="text-paper" />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 border-t border-ink-line pt-3">
        <div>
          <div className="flex items-center gap-1.5 text-label font-semibold text-accent-500">
            <TrendingUp className="h-4 w-4" strokeWidth={2} aria-hidden /> Entró
          </div>
          <div className="tabular font-heading text-figure font-bold text-paper">
            <Money value={mes.entro} className="text-paper" />
          </div>
          <div className="text-meta text-text-on-dark">{mes.pagosRecibidos} pagos</div>
        </div>
        <div>
          <div className="flex items-center gap-1.5 text-label font-semibold text-accent-500">
            <TrendingDown className="h-4 w-4" strokeWidth={2} aria-hidden /> Salió
          </div>
          <div className="tabular font-heading text-figure font-bold text-paper">
            <Money value={mes.salio} className="text-paper" />
          </div>
          <div className="text-meta text-text-on-dark">{mes.gastos} gastos y sueldos</div>
        </div>
      </div>
      <p className="mt-3 text-meta leading-snug text-text-on-dark">
        Es lo que entró menos lo que salió en {mesNombre}. No es la plata que hay en el banco.
      </p>
    </Blueprint>
  );

  const flota = (
    <section>
      <SectionLabel
        trailing={
          <Link href="/maquinas" className="inline-flex min-h-12 items-center gap-1 text-meta font-semibold text-ink underline underline-offset-4">
            Ver máquinas
          </Link>
        }
      >
        Máquinas · {machines.length} equipos
      </SectionLabel>
      <div className="mt-3 grid grid-cols-3 gap-2.5">
        {FLEET_STATUS_ORDER.map((status) => {
          const Icon = machineStatusIcon(status);
          return (
            <Link
              key={status}
              href={`/maquinas?mfilter=${status}`}
              className="border border-t-4 border-divider p-2.5 hover:bg-surface"
              style={{ borderTopColor: STATUS_BORDER_VAR[status] }}
            >
              <Icon aria-hidden className="h-5 w-5 text-ink" strokeWidth={1.8} />
              <div className="tabular mt-1 font-heading text-figure font-bold text-ink">{fleet[status]}</div>
              <div className="text-label font-semibold text-text-2">{machineStatusLabel(status)}</div>
            </Link>
          );
        })}
      </div>
    </section>
  );

  const alertasBlock =
    alertas.length > 0 ? (
      <section>
        <SectionLabel>Máquinas con alerta</SectionLabel>
        <ul className="mt-3 flex flex-col gap-2">
          {alertas.map((a) => (
            <li key={`${a.code}-${a.reason}`}>
              <Link href={`/maquinas?maquina=${a.code}${a.plata ? "&mtab=rendimiento" : ""}`} className="flex min-h-16 items-center gap-3 border border-divider p-3 hover:bg-surface">
                <Plate>{a.code}</Plate>
                <span className="min-w-0 flex-1">
                  <span className="block text-body font-semibold text-ink">{a.name}</span>
                  <span className="block text-meta text-status-maintenance-text">{a.reason}</span>
                </span>
                <ChevronRight aria-hidden className="h-5 w-5 shrink-0 text-text-3" strokeWidth={1.8} />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    ) : null;

  const resumen = (
    <>
      <div className="border border-divider p-3">
        <BalanceChart months={history} height={140} gap={9} />
      </div>
      <div className="border border-divider p-3">
        <SectionLabel>A dónde se fue la plata</SectionLabel>
        <ExpenseBreakdown items={breakdown} barHeight={9} className="mt-3" />
      </div>
      <div className="border border-divider p-3">
        <MachineProfitChart data={machineFin} barHeight={10} />
      </div>
      <section>
        <SectionLabel>Últimos movimientos</SectionLabel>
        <div className="mt-3 flex flex-col gap-2">
          {movements.map((m) => (
            <Link key={m.id} href={m.href} className="flex min-h-16 items-center gap-3 border border-divider p-2.5 hover:bg-surface">
              <CategoryIcon kind={m.kind === "income" ? "income" : m.cat!} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-body font-semibold text-ink">{m.title}</span>
                <span className="block truncate text-meta text-text-3">{m.sub}</span>
              </span>
              <span className={cn("tabular shrink-0 text-body font-semibold", m.kind === "income" ? "text-status-working-text" : "text-ink")}>
                {m.kind === "income" ? "+" : ""}
                <Money value={m.amount} sign={m.kind === "expense" ? "negative" : "none"} />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );

  return (
    <>
      {/* ---------- MÓVIL ---------- */}
      <div className="lg:hidden">
        <MobileHeader title="Inicio" meta={capitalize(monthYearLabel(mesKey))} />
        <main className="flex flex-col gap-5 px-4 pt-4 pb-[110px]">
          {me.role === "accountant" ? (
            <>
              {balance}
              <ResumenLink role={me.role} />
              <SetupCard />
              {resumenTarjetas}
              {resumen}
              {flota}
              {alertasBlock}
            </>
          ) : (
            <>
              {paraAtender}
              {balance}
              <ResumenLink role={me.role} />
              <SetupCard />
              {flota}
              {alertasBlock}
              <Button
                type="button"
                variant="outline"
                aria-expanded={resumenAbierto}
                onClick={() => setResumenAbierto((v) => !v)}
              >
                <ChevronDown aria-hidden className={cn("transition-transform", resumenAbierto && "rotate-180")} />
                {resumenAbierto ? "Ocultar resumen y gráficas" : "Ver resumen y gráficas del mes"}
              </Button>
              {resumenAbierto ? resumen : null}
            </>
          )}
        </main>
      </div>

      {/* ---------- ESCRITORIO ---------- */}
      <div className="hidden lg:flex lg:flex-1 lg:flex-col">
        <DesktopTopbar title={`Inicio · ${monthYearLabel(mesKey)}`} />
        <main className="flex-1 overflow-y-auto px-6 py-5 pb-8">
          <div className="grid grid-cols-[1.1fr_1fr] gap-5">
            <div className="flex flex-col gap-5">
              {me.role === "accountant" ? resumenTarjetas : paraAtender}
              {flota}
              {alertasBlock}
            </div>
            <div className="flex flex-col gap-5">
              {balance}
              <ResumenLink role={me.role} />
              {resumen}
            </div>
          </div>
        </main>
      </div>
    </>
  );
}

/** Acceso al resumen del mes (agy Fase 4 §2): principal para el contador. */
function ResumenLink({ role }: { role: AppRole }) {
  return (
    <Button
      render={<Link href="/resumen" />}
      nativeButton={false}
      variant={role === "accountant" ? "default" : "outline"}
      size={role === "accountant" ? "lg" : "default"}
      className="w-full"
    >
      {role === "accountant" ? "Ver resumen del mes y descargar" : "Resumen del mes y cierre"}
    </Button>
  );
}
