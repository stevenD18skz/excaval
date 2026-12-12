"use client";

import { Plus } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { MobileHeader } from "@/components/layout/mobile-header";
import { DesktopTopbar } from "@/components/layout/desktop-topbar";
import { Segmented } from "@/components/shared/segmented";
import { Money } from "@/components/shared/money";
import { ExpenseCard } from "@/components/features/expenses/expense-card";
import { PayrollRow } from "@/components/features/expenses/payroll-row";
import { ExpenseFormOverlay } from "@/components/features/expenses/expense-form";
import { showActionToast } from "@/components/layout/action-toast";
import { Button } from "@/components/ui/button";
import { useExcavalStore, type NewExpenseInput } from "@/lib/excaval/store";
import { payroll } from "@/lib/excaval/seed-data";
import { computeMonth, payrollStatus } from "@/lib/excaval/aggregates";
import {
  capitalize,
  monthKey,
  monthName,
  monthYearLabel,
  payrollPeriodLabel,
  payrollPeriodOf,
  today,
} from "@/lib/excaval/dates";
import { formatMoney } from "@/lib/excaval/money";
import { EXPENSE_CAT_META, type ExpenseCat } from "@/lib/excaval/types";
import { cn } from "@/lib/utils";

type SalidasTab = "gastos" | "sueldos";
type CatFilter = "todas" | ExpenseCat;

const CATEGORY_CHIPS: ExpenseCat[] = ["REPUESTO", "REPARACION", "GASOLINA", "OTRO"];

function buildHref(base: string, params: URLSearchParams) {
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}

export function SalidasView() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const tab = ((searchParams.get("salidas") as SalidasTab) || "gastos") as SalidasTab;
  const catFilter = ((searchParams.get("cat") as CatFilter) || "todas") as CatFilter;
  const formOpen = searchParams.get("sheet") === "form";

  const expenses = useExcavalStore((s) => s.expenses);
  const machines = useExcavalStore((s) => s.machines);
  const invoices = useExcavalStore((s) => s.invoices);
  const payments = useExcavalStore((s) => s.payments);
  const addExpense = useExcavalStore((s) => s.addExpense);
  const payPayroll = useExcavalStore((s) => s.payPayroll);
  const undoExpense = useExcavalStore((s) => s.undoExpense);

  function setParams(mutate: (params: URLSearchParams) => void) {
    const params = new URLSearchParams(searchParams.toString());
    mutate(params);
    router.push(buildHref("/salidas", params));
  }

  function setTab(next: string) {
    setParams((params) => {
      if (next === "gastos") params.delete("salidas");
      else params.set("salidas", next);
      params.delete("cat");
    });
  }

  function setCat(next: string) {
    setParams((params) => {
      if (next === "todas") params.delete("cat");
      else params.set("cat", next);
    });
  }

  function openForm() {
    setParams((params) => params.set("sheet", "form"));
  }

  function closeForm() {
    setParams((params) => params.delete("sheet"));
  }

  function handleSaveExpense(input: NewExpenseInput) {
    const expense = addExpense(input);
    if (!expense) {
      showActionToast("No se pudo guardar: revisa el monto y la descripción.");
      return;
    }
    setParams((params) => {
      params.delete("sheet");
      params.delete("salidas");
      params.delete("cat");
    });
    showActionToast(
      `Salida registrada · ${EXPENSE_CAT_META[input.cat].label} ${formatMoney(
        input.amount
      )}. Egresos del mes actualizados.`,
      () => undoExpense(expense.id)
    );
  }

  const hoy = today();
  const mesKey = monthKey(hoy);
  const mesNombre = monthName(mesKey);
  const mes = computeMonth(mesKey, invoices, payments, expenses);
  const egresosTotal = mes.salio;
  const gastosOpTotal = mes.gastosOp;

  const quincena = payrollPeriodOf(hoy);
  const quincenaLabel = payrollPeriodLabel(quincena);
  const nominaEstado = payrollStatus(payroll, expenses, quincena);
  const pagados = nominaEstado.filter((p) => p.paid);
  const nominaQuincena = pagados.reduce((acc, p) => acc + p.amount, 0);
  const nominaPendiente = nominaEstado
    .filter((p) => !p.paid)
    .reduce((acc, p) => acc + p.amount, 0);

  function handlePay(payrollId: string) {
    // Se paga la quincena que el usuario está viendo en pantalla. Si la pestaña
    // quedó abierta del 15 al 16, pagar la 1ra quincena atrasada es legítimo;
    // al recargar, la 2da aparece pendiente, que es la verdad.
    const expense = payPayroll(payrollId, quincena);
    if (!expense) return;
    const entry = payroll.find((p) => p.id === payrollId);
    showActionToast(
      `Sueldo de ${entry?.name ?? "operario"} pagado: ${formatMoney(expense.amount)}. Quedó anotado en Salidas.`,
      () => undoExpense(expense.id)
    );
  }

  const gastoExpenses = expenses
    .filter((e) => e.cat !== "SUELDO")
    .sort((a, b) => b.date.localeCompare(a.date));
  const filteredExpenses =
    catFilter === "todas" ? gastoExpenses : gastoExpenses.filter((e) => e.cat === catFilter);

  const machineCodes = machines.map((m) => m.code);

  const tabOptions = [
    { value: "gastos", label: "Gastos" },
    { value: "sueldos", label: "Sueldos" },
  ];

  const chipOptions = [
    { value: "todas", label: "Todas", count: gastoExpenses.length },
    ...CATEGORY_CHIPS.map((cat) => ({
      value: cat,
      label: EXPENSE_CAT_META[cat].label,
      count: gastoExpenses.filter((e) => e.cat === cat).length,
    })),
  ];

  return (
    <>
      {/* ---------- MÓVIL ---------- */}
      <div className="lg:hidden">
        <MobileHeader title="Salidas" meta={capitalize(monthYearLabel(mesKey))} />

        <main className="flex flex-col gap-4 px-4 pt-4 pb-[150px]">
          <div className="bg-ink p-4 text-paper">
            <span className="text-label font-semibold text-accent-500">Salió en {mesNombre}</span>
            <div className="tabular mt-1 font-heading text-hero font-bold">
              <Money value={egresosTotal} className="text-paper" />
            </div>
            <div className="mt-1 text-meta text-text-on-dark">Gastos y sueldos pagados este mes</div>
          </div>

          <Segmented label="Ver gastos o sueldos" value={tab} onChange={setTab} options={tabOptions} tone="accent" />

          {tab === "gastos" ? (
            <>
              <div role="group" aria-label="Filtrar por categoría" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
                {chipOptions.map((chip) => {
                  const active = chip.value === catFilter;
                  return (
                    <button
                      key={chip.value}
                      type="button"
                      onClick={() => setCat(chip.value)}
                      aria-pressed={active}
                      className={cn(
                        "min-h-12 shrink-0 border px-4 text-meta font-semibold",
                        active
                          ? "border-ink bg-ink text-paper"
                          : "border-border-control bg-paper text-text-2"
                      )}
                    >
                      {chip.label} · {chip.count}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col gap-3">
                {filteredExpenses.length === 0 ? (
                  <p className="border border-dashed border-border-control p-4 text-center text-body text-text-2">
                    No hay gastos de esta categoría en {mesNombre}.
                  </p>
                ) : null}
                {filteredExpenses.map((exp) => (
                  <ExpenseCard key={exp.id} expense={exp} />
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="border border-ink bg-surface p-4">
                <span className="text-label font-semibold text-text-2">
                  Nómina · {quincenaLabel}
                </span>
                <div className="tabular mt-1 font-heading text-title font-bold text-ink">
                  <Money value={nominaQuincena} />
                </div>
                <div className="mt-1 text-meta text-text-2">
                  Pagados {pagados.length} de {payroll.length} operarios
                  {nominaPendiente > 0 ? ` · faltan ${formatMoney(nominaPendiente)}` : " · todos al día"}
                </div>
              </div>

              <div className="flex flex-col gap-3">
                {nominaEstado.map((entry) => (
                  <PayrollRow key={entry.id} entry={entry} onPay={handlePay} />
                ))}
              </div>
            </>
          )}
        </main>

        <div className="fixed inset-x-0 bottom-[calc(67px+env(safe-area-inset-bottom))] z-20 border-t border-divider bg-paper px-4 py-2.5">
          <Button type="button" size="lg" className="w-full" onClick={openForm}>
            <Plus aria-hidden strokeWidth={2} />
            Anotar gasto
          </Button>
        </div>
      </div>

      {/* ---------- ESCRITORIO ---------- */}
      <div className="hidden lg:flex lg:flex-1 lg:flex-col">
        <DesktopTopbar title={`Salidas · ${monthYearLabel(mesKey)}`} />

        <main className="flex-1 overflow-y-auto px-6 py-5 pb-8">
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <Segmented
                label="Ver gastos o sueldos"
                value={tab}
                onChange={setTab}
                options={tabOptions}
                tone="accent"
                size="desktop"
                className="shrink-0"
              />
              <span className="h-px flex-1 bg-divider" />
              <Button type="button" size="lg" onClick={openForm}>
                <Plus aria-hidden strokeWidth={2} />
                Anotar gasto
              </Button>
            </div>

            <div className="grid grid-cols-3 gap-3.5">
              <div className="bg-ink p-4 text-paper">
                <span className="text-label font-semibold text-accent-500">
                  Salió en {mesNombre}
                </span>
                <div className="tabular mt-1 font-heading text-title font-bold">
                  <Money value={egresosTotal} className="text-paper" />
                </div>
              </div>
              <div className="border border-divider p-4">
                <span className="text-label font-semibold text-text-2">
                  Nómina · {quincenaLabel}
                </span>
                <div className="tabular mt-1.5 font-heading text-title font-bold text-ink">
                  <Money value={nominaQuincena} />
                </div>
                <div className="mt-1 text-meta text-text-3">
                  Pagados {pagados.length} de {payroll.length}
                  {nominaPendiente > 0 ? ` · faltan ${formatMoney(nominaPendiente)}` : ""}
                </div>
              </div>
              <div className="border border-divider p-4">
                <span className="text-label font-semibold text-text-2">
                  Gastos de {mesNombre} (sin sueldos)
                </span>
                <div className="tabular mt-1.5 font-heading text-title font-bold text-ink">
                  <Money value={gastosOpTotal} />
                </div>
                <div className="mt-1 text-meta text-text-3">
                  Repuestos, reparaciones, combustible y otros
                </div>
              </div>
            </div>

            {tab === "gastos" ? (
              <>
                <div role="group" aria-label="Filtrar por categoría" className="flex flex-wrap gap-2">
                  {chipOptions.map((chip) => {
                    const active = chip.value === catFilter;
                    return (
                      <button
                        key={chip.value}
                        type="button"
                        onClick={() => setCat(chip.value)}
                        aria-pressed={active}
                        className={cn(
                          "min-h-12 border px-4 text-meta font-semibold",
                          active
                            ? "border-ink bg-ink text-paper"
                            : "border-border-control bg-paper text-text-2 hover:bg-surface"
                        )}
                      >
                        {chip.label} · {chip.count}
                      </button>
                    );
                  })}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {filteredExpenses.map((exp) => (
                    <ExpenseCard key={exp.id} expense={exp} size="lg" />
                  ))}
                </div>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {nominaEstado.map((entry) => (
                  <PayrollRow key={entry.id} entry={entry} onPay={handlePay} size="lg" />
                ))}
              </div>
            )}
          </div>
        </main>
      </div>

      <ExpenseFormOverlay
        open={formOpen}
        onOpenChange={(open) => {
          if (!open) closeForm();
        }}
        machineCodes={machineCodes}
        onSubmit={handleSaveExpense}
      />
    </>
  );
}
