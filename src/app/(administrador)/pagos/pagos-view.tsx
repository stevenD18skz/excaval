"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Lock, Plus } from "lucide-react";
import { useEffect } from "react";
import { MobileHeader } from "@/components/layout/mobile-header";
import { DesktopTopbar } from "@/components/layout/desktop-topbar";
import { Segmented } from "@/components/shared/segmented";
import { Money } from "@/components/shared/money";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { ExpenseCard } from "@/components/features/expenses/expense-card";
import { PayableCard } from "@/components/features/expenses/payable-card";
import { PayrollRow } from "@/components/features/expenses/payroll-row";
import { usePanel } from "@/components/features/anotar/panel-context";
import { useConfirmPayments } from "@/components/features/anotar/use-confirm";
import { AvisoItem } from "@/components/features/anotar/aviso-item";
import { useAvisos } from "@/lib/excaval/use-views";
import { useExcavalData } from "@/lib/excaval/data-context";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { computeMonth, payrollStatus } from "@/lib/excaval/aggregates";
import {
  addDays,
  capitalize,
  monthKey,
  monthName,
  monthYearLabel,
  payrollPeriodLabel,
  payrollPeriodOf,
  previousPayrollPeriod,
  shiftMonth,
  today,
  type PayrollPeriod,
} from "@/lib/excaval/dates";
import { formatMoney } from "@/lib/excaval/money";
import { EXPENSE_CAT_META, type ExpenseCat } from "@/lib/excaval/types";
import { cn } from "@/lib/utils";

type Tab = "por-pagar" | "gastos" | "nomina";
type FiltroPagar = "todos" | "vencidos" | "semana" | "aprobacion" | "repiten";

function nextPayrollPeriod(period: PayrollPeriod): PayrollPeriod {
  const month = period.slice(0, 7);
  return period.endsWith("Q1") ? `${month}-Q2` : `${shiftMonth(month, 1)}-Q1`;
}

function buildHref(params: URLSearchParams) {
  const qs = params.toString();
  return qs ? `/pagos?${qs}` : "/pagos";
}

/** Pagos (D-009): Por pagar · Gastos · Nómina. */
export function PagosView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tab = (searchParams.get("tab") as Tab) || "por-pagar";
  const filtro = (searchParams.get("f") as FiltroPagar) || "todos";
  const catFilter = searchParams.get("cat") ?? "todas";
  const proveedor = searchParams.get("proveedor");
  const pagoId = searchParams.get("pago");

  const me = useExcavalData((d) => d.me);
  const payables = useExcavalData((d) => d.payables);
  const expenses = useExcavalData((d) => d.expenses);
  const invoices = useExcavalData((d) => d.invoices);
  const payments = useExcavalData((d) => d.payments);
  const payroll = useExcavalData((d) => d.payroll);
  const reviews = useExcavalData((d) => d.reviews);
  const closures = useExcavalData((d) => d.closures);
  const actions = useExcavalActions();
  const { open } = usePanel();
  const confirm = useConfirmPayments();
  // La secretaria ve aquí lo que un socio no aprobó, con el motivo (D-031).
  const rechazos = useAvisos().filter((a) => a.kind === "rechazo");

  const hoy = today();
  const semana = addDays(hoy, 7);
  const mesKey = monthKey(hoy);
  const [gastosMes, setGastosMes] = useState(mesKey);
  const [quincena, setQuincena] = useState<PayrollPeriod>(payrollPeriodOf(hoy));
  const [confirmando, setConfirmando] = useState(false);

  const mes = computeMonth(mesKey, invoices, payments, expenses);
  // Incluye lo que espera aprobación: también se debe, aunque falte el visto bueno.
  const deboTotal = payables.reduce((a, p) => a + p.remaining, 0);
  const vencidos = payables.filter((p) => p.dueOn < hoy);
  const esperando = payables.filter((p) => p.awaitingApproval);

  // Desde el buscador: lleva la tarjeta a la vista.
  useEffect(() => {
    if (pagoId) document.getElementById(`pago-${pagoId}`)?.scrollIntoView({ block: "center" });
  }, [pagoId]);

  function setParam(key: string, value: string | null) {
    const params = new URLSearchParams(searchParams.toString());
    if (value === null) params.delete(key);
    else params.set(key, value);
    if (key === "tab") {
      params.delete("f");
      params.delete("cat");
    }
    router.push(buildHref(params));
  }

  // ── Por pagar ──
  const filtroCount: Record<FiltroPagar, number> = {
    todos: payables.length,
    vencidos: vencidos.length,
    semana: payables.filter((p) => p.dueOn >= hoy && p.dueOn <= semana).length,
    aprobacion: esperando.length,
    repiten: payables.filter((p) => p.frequency).length,
  };
  const proveedorName = proveedor ? (payables.find((p) => p.partyId === proveedor)?.partyName ?? "Proveedor") : null;
  const porPagar = payables.filter((p) => !proveedor || p.partyId === proveedor).filter((p) =>
    filtro === "vencidos"
      ? p.dueOn < hoy
      : filtro === "semana"
        ? p.dueOn >= hoy && p.dueOn <= semana
        : filtro === "aprobacion"
          ? p.awaitingApproval
          : filtro === "repiten"
            ? !!p.frequency
            : true
  );

  // ── Gastos ──
  const gastosDelMes = expenses
    .filter((e) => e.cat !== "SUELDO" && monthKey(e.date) === gastosMes)
    .sort((a, b) => b.date.localeCompare(a.date));
  const catsPresentes = [...new Set(gastosDelMes.map((e) => e.cat))];
  const sinSoporte = gastosDelMes.filter((e) => !e.photo);
  const porRevisar = gastosDelMes.filter((e) => e.needsReview);
  const gastosFiltrados = gastosDelMes.filter((e) =>
    catFilter === "todas"
      ? true
      : catFilter === "sin-soporte"
        ? !e.photo
        : catFilter === "por-revisar"
          ? e.needsReview
          : e.cat === catFilter
  );
  const gastoChips = [
    { value: "todas", label: "Todos", count: gastosDelMes.length },
    ...(sinSoporte.length ? [{ value: "sin-soporte", label: "Sin soporte", count: sinSoporte.length }] : []),
    ...(me.role === "owner" && porRevisar.length
      ? [{ value: "por-revisar", label: "Por revisar", count: porRevisar.length }]
      : []),
    ...catsPresentes.map((c: ExpenseCat) => ({
      value: c,
      label: EXPENSE_CAT_META[c].label,
      count: gastosDelMes.filter((e) => e.cat === c).length,
    })),
  ];

  // ── Nómina ──
  const estado = payrollStatus(payroll, expenses, quincena);
  const faltan = estado.filter((p) => !p.paid);
  const pagados = estado.filter((p) => p.paid);
  const faltaTotal = faltan.reduce((a, p) => a + p.amount, 0);
  const actual = payrollPeriodOf(hoy);
  const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);
  const ordenados = [...[...faltan].sort(byName), ...[...pagados].sort(byName)];

  const tabOptions = [
    { value: "por-pagar", label: "Por pagar", count: payables.length },
    { value: "gastos", label: "Gastos" },
    { value: "nomina", label: "Nómina", count: payrollStatus(payroll, expenses, actual).filter((p) => !p.paid).length },
  ];

  const banda =
    me.role === "owner" && (esperando.length > 0 || reviews.length > 0) ? (
      <button
        type="button"
        onClick={() => open({ kind: "aprobaciones" })}
        className="flex min-h-14 w-full items-center justify-between gap-3 border-2 border-ink bg-status-available-bg px-4 py-3 text-left"
      >
        <span>
          <span className="block text-body font-semibold text-ink">
            {esperando.length + reviews.length === 1 ? "1 pago espera" : `${esperando.length + reviews.length} pagos esperan`} tu visto bueno
          </span>
          <span className="block text-meta text-text-2">
            {esperando.length} por aprobar · {reviews.length} por revisar
          </span>
        </span>
        <span className="text-meta font-semibold underline underline-offset-4">Revisar</span>
      </button>
    ) : null;

  const porPagarSection = (
    <>
      {rechazos.length > 0 ? (
        <section aria-label="No aprobados" className="flex flex-col gap-2">
          <h2 className="text-meta font-semibold text-status-maintenance-text">No aprobados · {rechazos.length}</h2>
          <ul className="flex flex-col gap-2">
            {rechazos.map((a) => (
              <AvisoItem key={a.key} aviso={a} />
            ))}
          </ul>
        </section>
      ) : null}
      {payables.length > 0 ? (
        <div className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:px-0">
          <Segmented
            label="Filtrar por pagar"
            value={filtro}
            onChange={(v) => setParam("f", v === "todos" ? null : v)}
            options={[
              { value: "todos", label: "Todos", count: filtroCount.todos },
              { value: "vencidos", label: "Vencidos", count: filtroCount.vencidos },
              { value: "semana", label: "Esta semana", count: filtroCount.semana },
              ...(filtroCount.aprobacion
                ? [
                    {
                      value: "aprobacion",
                      label: me.role === "owner" ? "Por aprobar" : "Esperando aprobación",
                      count: filtroCount.aprobacion,
                    },
                  ]
                : []),
              ...(filtroCount.repiten ? [{ value: "repiten", label: "Se repiten", count: filtroCount.repiten }] : []),
            ]}
            className="min-w-max"
          />
        </div>
      ) : null}
      {payables.length === 0 ? (
        <EmptyState
          title="No tienes pagos pendientes"
          text="Anota tus cuentas por pagar, cuotas o SOAT para que no se te pasen."
          action={actions.canWrite ? { label: "Anotar algo por pagar", onClick: () => open({ kind: "por-pagar" }) } : undefined}
        />
      ) : porPagar.length === 0 ? (
        <EmptyState
          title="No hay resultados con este filtro"
          text="No encontramos pagos que coincidan con lo que elegiste."
          action={{ label: "Ver todos", onClick: () => setParam("f", null) }}
        />
      ) : null}
      {proveedorName ? (
        <button
          type="button"
          onClick={() => setParam("proveedor", null)}
          className="flex min-h-12 w-fit items-center gap-2 border border-ink bg-ink px-3 text-meta font-semibold text-paper"
        >
          Proveedor: {proveedorName} <span aria-hidden>×</span>
          <span className="sr-only">Quitar filtro</span>
        </button>
      ) : null}
      <div className="grid gap-3 lg:grid-cols-2">
        {porPagar.map((p) => (
          <div key={p.id} id={`pago-${p.id}`} className={cn(pagoId === p.id && "ring-4 ring-accent-500")}>
            <PayableCard payable={p} />
          </div>
        ))}
      </div>
    </>
  );

  const mesCerrado = closures.some((c) => c.month === gastosMes && !c.reopenedAt);
  const gastosSection = (
    <>
      {mesCerrado ? (
        <p className="flex items-center gap-2 border border-status-working bg-status-working-bg p-3 text-body font-semibold text-ink">
          <Lock aria-hidden className="h-5 w-5" /> {capitalize(monthName(gastosMes))} está cerrado: solo consulta.
        </p>
      ) : null}
      <div className="flex items-center justify-between gap-2 border border-divider">
        <Button type="button" variant="ghost" size="icon" aria-label="Mes anterior" onClick={() => setGastosMes(shiftMonth(gastosMes, -1))}>
          <ChevronLeft aria-hidden />
        </Button>
        <span className="text-body font-semibold text-ink">{capitalize(monthYearLabel(gastosMes))}</span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Mes siguiente"
          disabled={gastosMes >= mesKey}
          onClick={() => setGastosMes(shiftMonth(gastosMes, 1))}
        >
          <ChevronRight aria-hidden />
        </Button>
      </div>
      {gastosDelMes.length > 0 ? (
        <div role="group" aria-label="Filtrar gastos" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
          {gastoChips.map((chip) => {
            const active = chip.value === catFilter;
            return (
              <button
                key={chip.value}
                type="button"
                onClick={() => setParam("cat", chip.value === "todas" ? null : chip.value)}
                aria-pressed={active}
                className={cn(
                  "min-h-12 shrink-0 border px-4 text-meta font-semibold",
                  active ? "border-ink bg-ink text-paper" : "border-border-control bg-paper text-text-2 hover:bg-surface"
                )}
              >
                {chip.label} · {chip.count}
              </button>
            );
          })}
        </div>
      ) : null}
      {gastosDelMes.length === 0 ? (
        <EmptyState
          title={`No hay gastos en ${monthName(gastosMes)}`}
          text="Anota compras de combustible, repuestos o reparaciones con foto del recibo."
          action={actions.canWrite ? { label: "Anotar gasto", onClick: () => open({ kind: "gasto" }) } : undefined}
        />
      ) : gastosFiltrados.length === 0 ? (
        <EmptyState
          title="No hay resultados con este filtro"
          text="No encontramos gastos que coincidan con lo que elegiste."
          action={{ label: "Ver todos", onClick: () => setParam("cat", null) }}
        />
      ) : null}
      <div className="grid gap-3 lg:grid-cols-2">
        {gastosFiltrados.map((e) => (
          <ExpenseCard key={e.id} expense={e} />
        ))}
      </div>
    </>
  );

  const nominaSection = (
    <>
      <div className="flex items-center justify-between gap-2 border border-divider">
        <Button type="button" variant="ghost" size="icon" aria-label="Quincena anterior" onClick={() => setQuincena(previousPayrollPeriod(quincena))}>
          <ChevronLeft aria-hidden />
        </Button>
        <span className="text-body font-semibold text-ink">{capitalize(payrollPeriodLabel(quincena))}</span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Quincena siguiente"
          disabled={quincena >= actual}
          onClick={() => setQuincena(nextPayrollPeriod(quincena))}
        >
          <ChevronRight aria-hidden />
        </Button>
      </div>

      {payroll.length === 0 ? (
        <EmptyState
          title="Todavía no hay operarios en nómina"
          text="Agrega tus operarios con su sueldo quincenal para llevar el control de pagos."
          action={actions.canWrite ? { label: "Agregar operario", onClick: () => open({ kind: "operario" }) } : undefined}
        />
      ) : (
        <>
          <div className="border border-ink bg-surface p-4">
            <p className="text-body font-semibold text-ink">
              Pagados {pagados.length} de {estado.length}
              {faltaTotal > 0 ? ` · faltan ${formatMoney(faltaTotal)}` : " · todos al día"}
            </p>
            {faltan.length > 0 && actions.canWrite ? (
              confirmando ? (
                <div className="mt-3 flex flex-col gap-2">
                  <p className="text-meta text-text-2">Se pagará a: {faltan.map((p) => p.name).join(", ")}.</p>
                  <div className="flex flex-col-reverse gap-2 sm:grid sm:grid-cols-2">
                    <Button type="button" variant="outline" onClick={() => setConfirmando(false)}>
                      Cancelar
                    </Button>
                    <Button
                      type="button"
                      onClick={() => {
                        setConfirmando(false);
                        actions.payPayrollAll(quincena, faltan.length, faltaTotal);
                      }}
                    >
                      Confirmar pago de {formatMoney(faltaTotal)}
                    </Button>
                  </div>
                </div>
              ) : (
                <Button type="button" size="lg" className="mt-3 w-full" onClick={() => setConfirmando(true)}>
                  Pagar quincena a {faltan.length === 1 ? "1 que falta" : `los ${faltan.length} que faltan`} ({formatMoney(faltaTotal)})
                </Button>
              )
            ) : null}
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            {ordenados.map((entry) => (
              <PayrollRow
                key={entry.id}
                entry={entry}
                onPay={actions.canWrite ? () => confirm.payroll(entry, quincena) : undefined}
              />
            ))}
          </div>
          {actions.canWrite ? (
            <Button type="button" variant="outline" className="self-start" onClick={() => open({ kind: "operario" })}>
              <Plus aria-hidden /> Nuevo operario
            </Button>
          ) : null}
        </>
      )}
    </>
  );

  const section = tab === "gastos" ? gastosSection : tab === "nomina" ? nominaSection : porPagarSection;
  const tabs = (size: "mobile" | "desktop") => (
    <Segmented
      label="Sección de pagos"
      value={tab}
      size={size}
      tone="accent"
      onChange={(v) => setParam("tab", v === "por-pagar" ? null : v)}
      options={tabOptions}
      className={size === "desktop" ? "shrink-0" : undefined}
    />
  );

  return (
    <>
      {/* ---------- MÓVIL ---------- */}
      <div className="lg:hidden">
        <MobileHeader title="Pagos" meta={capitalize(monthYearLabel(mesKey))} />
        <main className="flex flex-col gap-4 px-4 pt-4 pb-[110px]">
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-ink p-4 text-paper">
              <span className="text-label font-semibold text-accent-500">Salió en {monthName(mesKey)}</span>
              <div className="tabular mt-1 font-heading text-figure font-bold">
                <Money value={mes.salio} className="text-paper" />
              </div>
            </div>
            <div className="border border-ink p-4">
              <span className="text-label font-semibold text-text-2">Debo pagar</span>
              <div className="tabular mt-1 font-heading text-figure font-bold text-ink">
                <Money value={deboTotal} />
              </div>
              <span className={cn("text-meta", vencidos.length ? "font-semibold text-status-maintenance-text" : "text-text-2")}>
                {vencidos.length} vencido{vencidos.length === 1 ? "" : "s"}
              </span>
            </div>
          </div>
          {banda}
          {tabs("mobile")}
          {section}
        </main>
      </div>

      {/* ---------- ESCRITORIO ---------- */}
      <div className="hidden lg:flex lg:flex-1 lg:flex-col">
        <DesktopTopbar title={`Pagos · ${monthYearLabel(mesKey)}`} />
        <main className="flex-1 overflow-y-auto px-6 py-5 pb-8">
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-3 gap-3.5">
              <div className="border border-ink p-4">
                <span className="text-label font-semibold text-text-2">Debo pagar</span>
                <div className="tabular mt-1.5 font-heading text-title font-bold text-ink">
                  <Money value={deboTotal} />
                </div>
                <span className={cn("text-meta", vencidos.length ? "font-semibold text-status-maintenance-text" : "text-text-2")}>
                  {vencidos.length} vencido{vencidos.length === 1 ? "" : "s"}
                </span>
              </div>
              <div className="bg-ink p-4 text-paper">
                <span className="text-label font-semibold text-accent-500">Salió en {monthName(mesKey)}</span>
                <div className="tabular mt-1 font-heading text-title font-bold">
                  <Money value={mes.salio} className="text-paper" />
                </div>
              </div>
              <div className="border border-divider p-4">
                <span className="text-label font-semibold text-text-2">Nómina · {payrollPeriodLabel(actual)}</span>
                <div className="tabular mt-1.5 font-heading text-title font-bold text-ink">
                  <Money value={payrollStatus(payroll, expenses, actual).filter((p) => p.paid).reduce((a, p) => a + p.amount, 0)} />
                </div>
              </div>
            </div>
            {banda}
            <div className="flex items-center gap-3">{tabs("desktop")}</div>
            {section}
          </div>
        </main>
      </div>
    </>
  );
}
