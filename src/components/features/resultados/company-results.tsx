"use client";

import { TrendingDown, TrendingUp } from "lucide-react";
import { Hero } from "@/components/layout/hero";
import { ChartCard } from "@/components/shared/charts/chart-card";
import { RankBars } from "@/components/shared/charts/bars";
import { DayChart } from "@/components/shared/charts/day-chart";
import { MonthColumns } from "@/components/shared/charts/month-columns";
import { CategoryIcon } from "@/components/shared/category-icon";
import { EmptyState } from "@/components/shared/empty-state";
import { InitialsTile } from "@/components/shared/item-card";
import { ListGroup, ListRow } from "@/components/shared/list";
import { balanceLabel, computeMonth, expenseBreakdown, porCobrar } from "@/lib/excaval/aggregates";
import { useExcavalData } from "@/lib/excaval/data-context";
import { capitalize, monthKey, monthName, monthYearLabel, today, type MonthKey } from "@/lib/excaval/dates";
import { formatMoney, formatSigned } from "@/lib/excaval/money";
import { daySeries, monthSeries, paidByClient, previousPeriod } from "@/lib/excaval/resultados";
import { useInvoiceViews } from "@/lib/excaval/use-views";
import { plural } from "@/lib/utils";

const MESES = 6;

/** Cómo le fue a la empresa en el mes: el resultado, el día a día, los meses, en qué se fue y quién pagó. */
export function CompanyResults({ mes }: { mes: MonthKey }) {
  const invoices = useExcavalData((d) => d.invoices);
  const payments = useExcavalData((d) => d.payments);
  const expenses = useExcavalData((d) => d.expenses);
  const clients = useExcavalData((d) => d.clients);
  const views = useInvoiceViews();
  const hoy = today();
  const nombre = monthName(mes);

  const m = computeMonth(mes, invoices, payments, expenses);
  const prev = previousPeriod(mes, hoy, payments, expenses);
  const meses = monthSeries(mes, MESES, payments, expenses);
  const gastos = expenseBreakdown(m.expenses);
  const pagaron = paidByClient(mes, invoices, payments, clients);
  const conSaldo = views.filter((i) => i.remaining > 0).length;
  const quieto = m.entro === 0 && m.salio === 0;

  const facturas = (
    <ListGroup title="Facturas">
      <ListRow
        title={`Facturado en ${nombre}`}
        sub={plural(invoices.filter((i) => monthKey(i.issuedOn) === mes).length, "factura nueva", "facturas nuevas")}
        amount={formatMoney(m.facturado)}
      />
      <ListRow title={`Cobrado en ${nombre}`} sub={plural(m.pagosRecibidos, "pago recibido", "pagos recibidos")} amount={formatMoney(m.entro)} />
      <ListRow href="/cobros" title="Te deben hoy" sub={`${plural(conSaldo, "factura", "facturas")} con saldo`} amount={formatMoney(porCobrar(views))} />
    </ListGroup>
  );

  if (quieto) {
    return (
      <>
        <EmptyState title={`No hay movimientos en ${monthYearLabel(mes)}`} text="Todavía no se anotaron cobros ni gastos en este mes." />
        {facturas}
      </>
    );
  }

  const hayAnterior = prev.entro > 0 || prev.salio > 0;
  const diferencia = m.balance - (prev.entro - prev.salio);
  const Flecha = diferencia >= 0 ? TrendingUp : TrendingDown;

  return (
    <>
      <Hero
        label={`${balanceLabel(m)} en ${nombre}`}
        value={formatSigned(m.balance)}
        parts={[
          { key: "in", label: "Entró", amount: m.entro, value: formatMoney(m.entro), tone: "in" },
          { key: "out", label: "Salió", amount: m.salio, value: formatMoney(m.salio), tone: "out" },
        ]}
      >
        {hayAnterior && diferencia !== 0 ? (
          <p className="mt-3 flex items-start gap-2 text-meta text-text-on-dark">
            <Flecha aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-paper" />
            <span>
              <strong className="tabular font-semibold text-paper">{formatMoney(Math.abs(diferencia))}</strong>{" "}
              {diferencia > 0 ? "mejor" : "por debajo"} que en {monthName(prev.key)}
              {prev.partial ? " a esta misma fecha" : ""}.
            </span>
          </p>
        ) : null}
      </Hero>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
        <ChartCard title={`${capitalize(nombre)}, día a día`}>
          <DayChart key={mes} series={daySeries(mes, hoy, payments, expenses)} />
        </ChartCard>
        <ChartCard title="Mes a mes">
          <MonthColumns key={mes} months={meses} />
        </ChartCard>
        {gastos.length > 0 ? (
          <ChartCard title="En qué se fue">
            <RankBars
              tone="out"
              items={gastos.map((g) => ({
                key: g.cat,
                href: g.cat === "SUELDO" ? "/pagos?tab=nomina" : `/pagos?tab=gastos&mes=${mes}&cat=${g.cat}`,
                icon: <CategoryIcon kind={g.cat} className="h-10 w-10" />,
                label: g.label,
                amount: g.amount,
                value: formatMoney(g.amount),
                note: `${g.pct}%`,
              }))}
            />
          </ChartCard>
        ) : null}
        <div className="flex min-w-0 flex-col gap-6">
          {pagaron.length > 0 ? (
            <ChartCard title="Quién pagó">
              <RankBars
                tone="in"
                items={pagaron.map((p) => ({
                  key: p.id,
                  href: `/clientes?cliente=${p.id}`,
                  icon: <InitialsTile name={p.name} />,
                  label: p.name,
                  amount: p.amount,
                  value: formatMoney(p.amount),
                }))}
              />
            </ChartCard>
          ) : null}
          {facturas}
        </div>
      </div>
      <p className="px-1 text-meta text-text-3">Cuenta solo la plata que entró o salió. No es el saldo del banco.</p>
    </>
  );
}
