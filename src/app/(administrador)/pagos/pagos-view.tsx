"use client";

import { useEffect } from "react";
import { ClipboardCheck, Lock, Plus } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { Sign } from "@/components/layout/sign";
import { Segmented } from "@/components/shared/segmented";
import { FilterChip } from "@/components/shared/filter-chip";
import { MonthStepper } from "@/components/shared/month-stepper";
import { CollapsibleGroup, ListGroup, ListRow } from "@/components/shared/list";
import { ProgressBar } from "@/components/shared/progress-bar";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { ExpenseRow } from "@/components/features/expenses/expense-row";
import { PayableRow } from "@/components/features/expenses/payable-row";
import { PayrollRow } from "@/components/features/expenses/payroll-row";
import { usePanel } from "@/components/features/anotar/panel-context";
import { useConfirmPayments } from "@/components/features/anotar/use-confirm";
import { AvisoItem } from "@/components/features/anotar/aviso-item";
import { useAvisos } from "@/lib/excaval/use-views";
import { useExcavalData } from "@/lib/excaval/data-context";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { useUrlParams } from "@/lib/excaval/use-url-params";
import { payrollStatus, sumAmounts } from "@/lib/excaval/aggregates";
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
  nextPayrollPeriod,
  parseMonth,
  parsePayrollPeriod,
  type PayrollPeriod,
} from "@/lib/excaval/dates";
import { formatMoney } from "@/lib/excaval/money";
import { EXPENSE_CAT_META, type ExpenseCat, type Payable } from "@/lib/excaval/types";
import { cn, plural } from "@/lib/utils";

const FILTRO_LABEL: Record<string, string> = {
  vencidos: "Vencidos",
  semana: "Vencen esta semana",
  aprobacion: "Esperan aprobación",
  repiten: "Se repiten",
};

const suma = (list: Payable[]) => formatMoney(list.reduce((a, p) => a + p.remaining, 0));

/** El letrero responde la pestaña que se está mirando: nunca una cifra que contradiga la lista de abajo. */
function PagosSign({ tab }: { tab: string }) {
  const { params } = useUrlParams("/pagos");
  const payables = useExcavalData((d) => d.payables);
  const expenses = useExcavalData((d) => d.expenses);
  const payroll = useExcavalData((d) => d.payroll);
  const hoy = today();
  const mesKey = monthKey(hoy);

  if (tab === "gastos") {
    const mes = parseMonth(params.get("mes"), mesKey);
    const delMes = expenses.filter((e) => monthKey(e.date) === mes);
    const nomina = delMes.filter((e) => e.cat === "SUELDO");
    const gastos = delMes.filter((e) => e.cat !== "SUELDO");
    return (
      <Sign
        label={`Gastos de ${monthName(mes)}`}
        value={formatMoney(sumAmounts(gastos))}
        sub={plural(gastos.length, "gasto", "gastos")}
        rows={[{ label: "Con la nómina", value: formatMoney(sumAmounts(gastos) + sumAmounts(nomina)) }]}
      />
    );
  }
  if (tab === "nomina" && payroll.length > 0) {
    const estado = payrollStatus(payroll, expenses, parsePayrollPeriod(params.get("q"), payrollPeriodOf(hoy)));
    const faltan = estado.filter((p) => !p.paid);
    return (
      <Sign
        label={faltan.length ? "Falta pagar de la quincena" : "Quincena pagada"}
        value={formatMoney(sumAmounts(faltan.length ? faltan : estado))}
        sub={faltan.length ? `${estado.length - faltan.length} de ${estado.length} operarios pagados` : `${plural(estado.length, "operario", "operarios")} al día`}
      />
    );
  }
  const vencidos = payables.filter((p) => p.dueOn < hoy).length;
  return (
    <Sign
      label="Debes"
      value={suma(payables)}
      sub={
        payables.length === 0
          ? "No tienes pagos pendientes"
          : `${plural(payables.length, "pago", "pagos")}, ${vencidos ? plural(vencidos, "vencido", "vencidos") : "ninguno vencido"}`
      }
      rows={[{ label: `Ya salió en ${monthName(mesKey)}`, value: formatMoney(sumAmounts(expenses.filter((e) => monthKey(e.date) === mesKey))) }]}
    />
  );
}

/** Pagos (D-009, D-044): Por pagar · Gastos · Nómina. */
export function PagosView() {
  const { params, set } = useUrlParams("/pagos");
  const tab = params.get("tab") ?? "por-pagar";
  const pagoId = params.get("pago");
  const { open } = usePanel();

  // Desde el buscador o un aviso: abre la ficha y limpia la dirección.
  useEffect(() => {
    if (!pagoId) return;
    open({ kind: "cuenta", payableId: pagoId });
    set({ pago: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo cuando llega otro pago
  }, [pagoId]);

  return (
    <PageShell title="Pagos" sign={<PagosSign tab={tab} />}>
      <Segmented
        label="Sección de pagos"
        value={tab}
        onChange={(v) => set({ tab: v === "por-pagar" ? null : v, f: null, cat: null, mes: null, q: null, proveedor: null })}
        options={[
          { value: "por-pagar", label: "Por pagar" },
          { value: "gastos", label: "Gastos" },
          { value: "nomina", label: "Nómina" },
        ]}
        className="lg:w-[520px]"
      />
      {tab === "gastos" ? <Gastos /> : tab === "nomina" ? <Nomina /> : <PorPagar />}
    </PageShell>
  );
}

function PorPagar() {
  const { params, set } = useUrlParams("/pagos");
  const filtro = params.get("f");
  const proveedor = params.get("proveedor");
  const role = useExcavalData((d) => d.me.role);
  const payables = useExcavalData((d) => d.payables);
  const reviews = useExcavalData((d) => d.reviews);
  const actions = useExcavalActions();
  const { open } = usePanel();
  // La secretaria ve aquí lo que un socio no aprobó, con el motivo (D-031).
  const rechazos = useAvisos().filter((a) => a.kind === "rechazo");

  const hoy = today();
  const semana = addDays(hoy, 7);
  const orden = [...payables].sort((a, b) => a.dueOn.localeCompare(b.dueOn));
  const aprobados = orden.filter((p) => !p.awaitingApproval);
  const grupos = {
    esperando: orden.filter((p) => p.awaitingApproval),
    vencidos: aprobados.filter((p) => p.dueOn < hoy),
    semana: aprobados.filter((p) => p.dueOn >= hoy && p.dueOn <= semana),
    despues: aprobados.filter((p) => p.dueOn > semana),
  };

  const filtrados =
    filtro || proveedor
      ? orden
          .filter((p) => !proveedor || p.partyId === proveedor)
          .filter((p) =>
            filtro === "vencidos"
              ? p.dueOn < hoy
              : filtro === "semana"
                ? p.dueOn >= hoy && p.dueOn <= semana
                : filtro === "aprobacion"
                  ? p.awaitingApproval
                  : filtro === "repiten"
                    ? !!p.frequency
                    : true
          )
      : null;

  if (filtrados) {
    const nombre = proveedor ? (payables.find((p) => p.partyId === proveedor)?.partyName ?? "Proveedor") : (FILTRO_LABEL[filtro!] ?? "Filtro");
    const quitar = () => set({ f: null, proveedor: null });
    return (
      <>
        <FilterChip label={nombre} onClear={quitar} />
        {filtrados.length > 0 ? (
          <ListGroup title={nombre} meta={suma(filtrados)}>
            {filtrados.map((p) => (
              <PayableRow key={p.id} payable={p} />
            ))}
          </ListGroup>
        ) : (
          <EmptyState title="No hay pagos así ahora" text="Quita el filtro para ver todo lo que debes." action={{ label: "Ver todos", onClick: quitar }} />
        )}
      </>
    );
  }

  return (
    <>
      {rechazos.length > 0 ? (
        <ListGroup title="No aprobados" tone="danger" meta={plural(rechazos.length, "pago", "pagos")}>
          {rechazos.map((a) => (
            <AvisoItem key={a.key} aviso={a} />
          ))}
        </ListGroup>
      ) : null}
      {role === "owner" && reviews.length > 0 ? (
        <ListGroup>
          <ListRow
            onClick={() => open({ kind: "aprobaciones" })}
            leading={
              <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-accent-500 text-ink">
                <ClipboardCheck className="h-5 w-5" strokeWidth={2} />
              </span>
            }
            title={`${plural(reviews.length, "pago hecho", "pagos hechos")} por revisar`}
            sub="Los pagó la secretaria: confirma que están bien"
          />
        </ListGroup>
      ) : null}
      {payables.length === 0 ? (
        <EmptyState
          title="No tienes pagos pendientes"
          text="Anota tus cuentas por pagar, cuotas o SOAT para que no se te pasen."
          action={actions.canWrite ? { label: "Anotar algo por pagar", onClick: () => open({ kind: "por-pagar" }) } : undefined}
        />
      ) : null}
      {grupos.esperando.length > 0 ? (
        <ListGroup title={role === "owner" ? "Por aprobar" : "Esperan aprobación"} meta={suma(grupos.esperando)}>
          {grupos.esperando.map((p) => (
            <PayableRow key={p.id} payable={p} quickPay />
          ))}
        </ListGroup>
      ) : null}
      {grupos.vencidos.length > 0 ? (
        <ListGroup title="Vencidos" meta={suma(grupos.vencidos)} tone="danger">
          {grupos.vencidos.map((p) => (
            <PayableRow key={p.id} payable={p} quickPay />
          ))}
        </ListGroup>
      ) : null}
      {grupos.semana.length > 0 ? (
        <ListGroup title="Esta semana" meta={suma(grupos.semana)}>
          {grupos.semana.map((p) => (
            <PayableRow key={p.id} payable={p} />
          ))}
        </ListGroup>
      ) : null}
      <CollapsibleGroup
        title="Más adelante"
        meta={suma(grupos.despues)}
        items={grupos.despues.map((p) => (
          <PayableRow key={p.id} payable={p} />
        ))}
      />
    </>
  );
}

function Gastos() {
  const { params, set } = useUrlParams("/pagos");
  const mesKey = monthKey(today());
  const mes = parseMonth(params.get("mes"), mesKey);
  const cat = params.get("cat") ?? "todas";
  const role = useExcavalData((d) => d.me.role);
  const expenses = useExcavalData((d) => d.expenses);
  const closures = useExcavalData((d) => d.closures);
  const actions = useExcavalActions();
  const { open } = usePanel();

  const delMes = expenses.filter((e) => e.cat !== "SUELDO" && monthKey(e.date) === mes).sort((a, b) => b.date.localeCompare(a.date));
  const sinSoporte = delMes.filter((e) => !e.photo);
  const porRevisar = delMes.filter((e) => e.needsReview);
  const lista = cat === "todas" ? delMes : cat === "sin-soporte" ? sinSoporte : cat === "por-revisar" ? porRevisar : delMes.filter((e) => e.cat === cat);
  const chips = [
    { value: "todas", label: "Todos", count: delMes.length },
    ...(sinSoporte.length ? [{ value: "sin-soporte", label: "Sin foto", count: sinSoporte.length }] : []),
    ...(role === "owner" && porRevisar.length ? [{ value: "por-revisar", label: "Por revisar", count: porRevisar.length }] : []),
    ...[...new Set(delMes.map((e) => e.cat))].map((c: ExpenseCat) => ({
      value: c as string,
      label: EXPENSE_CAT_META[c].label,
      count: delMes.filter((e) => e.cat === c).length,
    })),
  ];
  const irA = (m: string) => set({ mes: m === mesKey ? null : m, cat: null });

  return (
    <>
      <MonthStepper
        label={
          <>
            {capitalize(monthYearLabel(mes))}
            {closures.some((c) => c.month === mes && !c.reopenedAt) ? (
              <span className="flex items-center gap-1 text-meta font-semibold text-text-2">
                <Lock aria-hidden className="h-4 w-4" /> Cerrado
              </span>
            ) : null}
          </>
        }
        prevLabel="Mes anterior"
        nextLabel="Mes siguiente"
        onPrev={() => irA(shiftMonth(mes, -1))}
        onNext={() => irA(shiftMonth(mes, 1))}
        nextDisabled={mes >= mesKey}
      />
      {chips.length > 2 ? (
        <div role="group" aria-label="Filtrar gastos" className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
          {chips.map((chip) => (
            <button
              key={chip.value}
              type="button"
              onClick={() => set({ cat: chip.value === "todas" ? null : chip.value })}
              aria-pressed={chip.value === cat}
              className={cn(
                "min-h-12 shrink-0 rounded-md px-4 text-meta font-semibold transition-colors duration-150",
                chip.value === cat ? "bg-ink text-paper" : "bg-paper text-ink hover:bg-surface-strong"
              )}
            >
              {chip.label} <span className="tabular">{chip.count}</span>
            </button>
          ))}
        </div>
      ) : null}
      {lista.length > 0 ? (
        <ListGroup title={chips.find((c) => c.value === cat && cat !== "todas")?.label ?? "Gastos"} meta={formatMoney(sumAmounts(lista))}>
          {lista.map((e) => (
            <ExpenseRow key={e.id} expense={e} />
          ))}
        </ListGroup>
      ) : delMes.length === 0 ? (
        <EmptyState
          title={`No hay gastos en ${monthName(mes)}`}
          text="Anota compras de combustible, repuestos o reparaciones con foto del recibo."
          action={actions.canWrite ? { label: "Anotar gasto", onClick: () => open({ kind: "gasto" }) } : undefined}
        />
      ) : (
        <EmptyState
          title={cat === "sin-soporte" ? "Todos los gastos tienen su foto" : "No hay gastos así este mes"}
          text="Quita el filtro para ver todos los gastos del mes."
          action={{ label: "Ver todos", onClick: () => set({ cat: null }) }}
        />
      )}
    </>
  );
}

function Nomina() {
  const { params, set } = useUrlParams("/pagos");
  const actual = payrollPeriodOf(today());
  const quincena = parsePayrollPeriod(params.get("q"), actual);
  const payroll = useExcavalData((d) => d.payroll);
  const expenses = useExcavalData((d) => d.expenses);
  const actions = useExcavalActions();
  const confirm = useConfirmPayments();
  const { open } = usePanel();

  const estado = payrollStatus(payroll, expenses, quincena).sort((a, b) => Number(a.paid) - Number(b.paid) || a.name.localeCompare(b.name));
  const faltan = estado.filter((p) => !p.paid);
  const pagados = estado.length - faltan.length;
  const irA = (q: PayrollPeriod) => set({ q: q === actual ? null : q });

  if (payroll.length === 0) {
    return (
      <EmptyState
        title="Todavía no hay operarios en nómina"
        text="Agrega tus operarios con su sueldo quincenal para llevar el control de pagos."
        action={actions.canWrite ? { label: "Agregar operario", onClick: () => open({ kind: "operario" }) } : undefined}
      />
    );
  }

  return (
    <>
      <MonthStepper
        label={capitalize(payrollPeriodLabel(quincena))}
        prevLabel="Quincena anterior"
        nextLabel="Quincena siguiente"
        onPrev={() => irA(previousPayrollPeriod(quincena))}
        onNext={() => irA(nextPayrollPeriod(quincena))}
        nextDisabled={quincena >= actual}
      />
      <div className="rounded-lg bg-paper p-4">
        <p className="text-body font-bold text-ink">
          Pagados {pagados} de {estado.length}
        </p>
        <ProgressBar pct={(pagados / estado.length) * 100} className="mt-2" />
        {faltan.length > 1 && actions.canWrite ? (
          <Button type="button" size="lg" className="mt-4 w-full lg:w-auto" onClick={() => confirm.payrollAll(faltan, quincena)}>
            {pagados === 0 ? "Pagar la quincena a todos" : `Pagar a los ${faltan.length} que faltan`}
          </Button>
        ) : null}
      </div>
      <ListGroup title="Operarios">
        {estado.map((entry) => (
          <PayrollRow key={entry.id} entry={entry} onPay={actions.canWrite ? () => confirm.payroll(entry, quincena) : undefined} />
        ))}
      </ListGroup>
      {actions.canWrite ? (
        <Button type="button" variant="outline" className="self-start" onClick={() => open({ kind: "operario" })}>
          <Plus aria-hidden /> Nuevo operario
        </Button>
      ) : null}
    </>
  );
}
