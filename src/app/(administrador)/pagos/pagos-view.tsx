"use client";

import { useEffect } from "react";
import { ClipboardCheck, Lock, Plus } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { Hero, SplitBar } from "@/components/layout/hero";
import { CategoryIcon } from "@/components/shared/category-icon";
import { RankBars } from "@/components/shared/charts/bars";
import { ChartCard } from "@/components/shared/charts/chart-card";
import { Segmented } from "@/components/shared/segmented";
import { ChipFilter } from "@/components/shared/chip-filter";
import { FilterChip } from "@/components/shared/filter-chip";
import { CardGroup } from "@/components/shared/item-card";
import { MonthStepper } from "@/components/shared/month-stepper";
import { ListGroup, ListRow } from "@/components/shared/list";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { ExpenseCard } from "@/components/features/expenses/expense-card";
import { PayableCard } from "@/components/features/expenses/payable-card";
import { PayrollCard } from "@/components/features/expenses/payroll-card";
import { usePanel } from "@/components/features/anotar/panel-context";
import { useConfirmPayments } from "@/components/features/anotar/use-confirm";
import { AvisoItem } from "@/components/features/anotar/aviso-item";
import { useAvisos } from "@/lib/excaval/use-views";
import { useExcavalData } from "@/lib/excaval/data-context";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { useUrlParams } from "@/lib/excaval/use-url-params";
import { expenseBreakdown, payrollStatus, sumAmounts } from "@/lib/excaval/aggregates";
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
import { plural } from "@/lib/utils";

const FILTRO_LABEL: Record<string, string> = {
  vencidos: "Vencidos",
  semana: "Vencen esta semana",
  aprobacion: "Esperan aprobación",
  repiten: "Se repiten",
  despues: "Vencen más adelante",
};

const total = (list: Payable[]) => list.reduce((a, p) => a + p.remaining, 0);
const suma = (list: Payable[]) => formatMoney(total(list));

/** Pagos (D-009, D-052): Por pagar · Gastos · Nómina. */
export function PagosView() {
  const { params, set } = useUrlParams("/pagos");
  const tab = params.get("tab") ?? "por-pagar";
  const pagoId = params.get("pago");
  const porPagar = useExcavalData((d) => d.payables.length);
  const operarios = useExcavalData((d) => d.payroll.length);
  const { open } = usePanel();

  // Desde el buscador o un aviso: abre la ficha y limpia la dirección.
  useEffect(() => {
    if (!pagoId) return;
    open({ kind: "cuenta", payableId: pagoId });
    set({ pago: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo cuando llega otro pago
  }, [pagoId]);

  return (
    <PageShell title="Pagos">
      <Segmented
        band
        label="Sección de pagos"
        value={tab}
        onChange={(v) => set({ tab: v === "por-pagar" ? null : v, f: null, cat: null, mes: null, q: null, proveedor: null })}
        options={[
          { value: "por-pagar", label: "Por pagar", count: porPagar },
          { value: "gastos", label: "Gastos" },
          { value: "nomina", label: "Nómina", count: operarios },
        ]}
        className="lg:w-[520px]"
      />
      {tab === "gastos" ? <Gastos /> : tab === "nomina" ? <Nomina /> : <PorPagar />}
    </PageShell>
  );
}

function PorPagar() {
  const { params, set } = useUrlParams("/pagos");
  const pedido = params.get("f");
  // Un filtro que no existe (un enlace viejo) es lo mismo que no filtrar.
  const filtro = pedido && Object.hasOwn(FILTRO_LABEL, pedido) ? pedido : null;
  const proveedor = params.get("proveedor");
  const role = useExcavalData((d) => d.me.role);
  const payables = useExcavalData((d) => d.payables);
  const reviews = useExcavalData((d) => d.reviews);
  const expenses = useExcavalData((d) => d.expenses);
  const payroll = useExcavalData((d) => d.payroll);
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

  const repiten = orden.filter((p) => p.frequency);
  const filtrados =
    filtro || proveedor
      ? orden
          .filter((p) => !proveedor || p.partyId === proveedor)
          .filter((p) =>
            // Los mismos grupos de las casillas: un pago por aprobar se cuenta una sola vez.
            filtro === "vencidos"
              ? grupos.vencidos.includes(p)
              : filtro === "semana"
                ? grupos.semana.includes(p)
                : filtro === "despues"
                  ? grupos.despues.includes(p)
                  : filtro === "aprobacion"
                    ? p.awaitingApproval
                    : filtro === "repiten"
                      ? !!p.frequency
                      : true
          )
      : null;

  const mesKey = monthKey(hoy);
  const salio = expenses.filter((e) => monthKey(e.date) === mesKey);
  const quincena = payrollStatus(payroll, expenses, payrollPeriodOf(hoy)).filter((p) => !p.paid);
  const casilla = (key: string) => ({
    key,
    active: filtro === key,
    onClick: () => set({ f: filtro === key ? null : key, proveedor: null }),
  });
  const panel =
    payables.length === 0 ? null : (
      <Hero
        stats={[
          { label: `Salió en ${monthName(mesKey)}`, value: formatMoney(sumAmounts(salio)), note: plural(salio.length, "pago", "pagos"), href: "/pagos?tab=gastos" },
          {
            label: "Falta de la quincena",
            value: formatMoney(sumAmounts(quincena)),
            note: quincena.length ? plural(quincena.length, "operario", "operarios") : "Todos pagados",
            href: "/pagos?tab=nomina",
          },
        ]}
        label="Debes"
        value={suma(payables)}
        sub={plural(payables.length, "pago pendiente", "pagos pendientes")}
        partsLabel="Filtrar por pagar"
        parts={[
          { ...casilla("vencidos"), label: `Vencido (${grupos.vencidos.length})`, tone: "loss", amount: total(grupos.vencidos), value: suma(grupos.vencidos) },
          { ...casilla("semana"), label: `Esta semana (${grupos.semana.length})`, tone: "soon", amount: total(grupos.semana), value: suma(grupos.semana) },
          { ...casilla("despues"), label: `Más adelante (${grupos.despues.length})`, tone: "rest", amount: total(grupos.despues), value: suma(grupos.despues) },
          { ...casilla("aprobacion"), label: `Por aprobar (${grupos.esperando.length})`, tone: "light", amount: total(grupos.esperando), value: suma(grupos.esperando) },
        ]}
      />
    );

  // Las casillas de arriba ya filtran por fecha y por aprobar: aquí solo lo que ellas no tienen.
  const filtros = (
    <ChipFilter
      label="Mostrar"
      value={filtro ?? "todos"}
      onChange={(v) => set({ f: v === "todos" ? null : v, proveedor: null })}
      options={[
        { value: "todos", label: "Todos", count: payables.length },
        { value: "repiten", label: "Se repiten", count: repiten.length },
      ]}
    />
  );

  if (filtrados) {
    const nombre = proveedor ? (payables.find((p) => p.partyId === proveedor)?.partyName ?? "Proveedor") : FILTRO_LABEL[filtro!];
    const quitar = () => set({ f: null, proveedor: null });
    return (
      <>
        {panel}
        {proveedor ? <FilterChip label={nombre} onClear={quitar} /> : filtros}
        {filtrados.length > 0 ? (
          <CardGroup title={nombre} meta={suma(filtrados)}>
            {filtrados.map((p) => (
              <PayableCard key={p.id} payable={p} />
            ))}
          </CardGroup>
        ) : (
          <EmptyState title="No hay pagos así ahora" text="Quita el filtro para ver todo lo que debes." action={{ label: "Ver todos", onClick: quitar }} />
        )}
      </>
    );
  }

  return (
    <>
      {panel}
      {payables.length > 0 ? filtros : null}
      {rechazos.length > 0 ? (
        <CardGroup title="No aprobados" tone="danger" meta={plural(rechazos.length, "pago", "pagos")} limit={8}>
          {rechazos.map((a) => (
            <AvisoItem key={a.key} aviso={a} card />
          ))}
        </CardGroup>
      ) : null}
      {role === "owner" && reviews.length > 0 ? (
        <ListGroup>
          <ListRow
            onClick={() => open({ kind: "aprobaciones" })}
            leading={
              <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-status-available-bg text-status-available-text">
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
      {grupos.vencidos.length > 0 ? (
        <CardGroup title="Vencidos" meta={suma(grupos.vencidos)} tone="danger">
          {grupos.vencidos.map((p) => (
            <PayableCard key={p.id} payable={p} />
          ))}
        </CardGroup>
      ) : null}
      {grupos.esperando.length > 0 ? (
        <CardGroup title={role === "owner" ? "Por aprobar" : "Esperan aprobación"} meta={suma(grupos.esperando)}>
          {grupos.esperando.map((p) => (
            <PayableCard key={p.id} payable={p} />
          ))}
        </CardGroup>
      ) : null}
      {grupos.semana.length > 0 ? (
        <CardGroup title="Esta semana" meta={suma(grupos.semana)}>
          {grupos.semana.map((p) => (
            <PayableCard key={p.id} payable={p} />
          ))}
        </CardGroup>
      ) : null}
      <CardGroup title="Más adelante" meta={suma(grupos.despues)} limit={8}>
        {grupos.despues.map((p) => (
          <PayableCard key={p.id} payable={p} />
        ))}
      </CardGroup>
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
  const porCategoria = expenseBreakdown(delMes);
  const nomina = sumAmounts(expenses.filter((e) => e.cat === "SUELDO" && monthKey(e.date) === mes));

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
      {delMes.length > 0 ? (
        <Hero
          label={`Gastos de ${monthName(mes)}`}
          value={formatMoney(sumAmounts(delMes))}
          sub={plural(delMes.length, "gasto, sin contar la nómina", "gastos, sin contar la nómina")}
          parts={porCategoria.map((c, i) => ({
            key: c.cat,
            label: c.label,
            amount: c.amount,
            value: formatMoney(c.amount),
            tone: i === 0 ? ("in" as const) : i === 1 ? ("light" as const) : i === 2 ? ("out" as const) : ("rest" as const),
            active: cat === c.cat,
            onClick: () => set({ cat: cat === c.cat ? null : c.cat }),
          }))}
          partsLabel="Filtrar por categoría"
          partsWide
          stats={[
            { label: "Nómina", value: formatMoney(nomina), note: `Pagada en ${monthName(mes)}`, href: "/pagos?tab=nomina" },
            { label: "Salió en total", value: formatMoney(sumAmounts(delMes) + nomina), note: "Ver en qué se fue", href: `/resumen?mes=${mes}` },
          ]}
        />
      ) : null}
      {chips.length > 2 ? (
        <ChipFilter label="Filtrar gastos" options={chips} value={cat} onChange={(v) => set({ cat: v === "todas" ? null : v })} />
      ) : null}
      {lista.length > 0 ? (
        <CardGroup key={`${mes}-${cat}`} title={chips.find((c) => c.value === cat && cat !== "todas")?.label ?? "Gastos"} meta={formatMoney(sumAmounts(lista))} limit={24}>
          {lista.map((e) => (
            <ExpenseCard key={e.id} expense={e} />
          ))}
        </CardGroup>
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
  // Las últimas seis quincenas, de la más nueva a la más vieja: qué se pagó y si quedó completa.
  const quincenas: PayrollPeriod[] = [actual];
  while (quincenas.length < 6) quincenas.push(previousPayrollPeriod(quincenas[quincenas.length - 1]));
  const historial = quincenas
    .map((q) => ({ q, pagos: expenses.filter((e) => e.payrollPeriod === q) }))
    .filter((h) => h.pagos.length > 0 || h.q === actual);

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
      <Hero
        label={faltan.length ? "Falta pagar de la quincena" : "Quincena pagada"}
        value={formatMoney(sumAmounts(faltan.length ? faltan : estado))}
        sub={`Pagados ${pagados} de ${estado.length} operarios`}
        stats={[
          { label: "Total de la quincena", value: formatMoney(sumAmounts(estado)), note: plural(estado.length, "operario", "operarios") },
          { label: "Ya pagado", value: formatMoney(sumAmounts(estado.filter((p) => p.paid))), note: `${pagados} de ${estado.length}` },
        ]}
      >
        <SplitBar
          className="mt-4 lg:mt-0"
          parts={estado.map((p) => ({ key: p.id, amount: p.amount, tone: p.paid ? ("in" as const) : ("rest" as const) })).sort((a, b) => a.tone.localeCompare(b.tone))}
        />
        {faltan.length > 1 && actions.canWrite ? (
          <Button type="button" variant="accent" size="lg" className="mt-4 w-full lg:w-auto" onClick={() => confirm.payrollAll(faltan, quincena)}>
            {pagados === 0 ? "Pagar la quincena a todos" : `Pagar a los ${faltan.length} que faltan`}
          </Button>
        ) : null}
      </Hero>
      <CardGroup title="Operarios" meta={String(estado.length)} min={340}>
        {estado.map((entry) => (
          <PayrollCard key={entry.id} entry={entry} onPay={actions.canWrite ? () => confirm.payroll(entry, quincena) : undefined} />
        ))}
      </CardGroup>
      <ChartCard title="Lo pagado, quincena a quincena">
        <RankBars
          tone="out"
          items={historial.map(({ q, pagos }) => ({
            key: q,
            href: q === actual ? "/pagos?tab=nomina" : `/pagos?tab=nomina&q=${q}`,
            icon: <CategoryIcon kind="SUELDO" />,
            label: `${capitalize(payrollPeriodLabel(q))}, ${plural(pagos.length, "operario", "operarios")}`,
            amount: sumAmounts(pagos),
            value: formatMoney(sumAmounts(pagos)),
          }))}
        />
      </ChartCard>
      {actions.canWrite ? (
        <Button type="button" variant="outline" className="self-start" onClick={() => open({ kind: "operario" })}>
          <Plus aria-hidden /> Nuevo operario
        </Button>
      ) : null}
    </>
  );
}
