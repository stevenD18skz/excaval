"use client";

import Link from "@/components/shared/enlace";
import { ChevronRight, CircleCheck, ClipboardCheck, Wrench, XCircle } from "lucide-react";
import { ExcavalIcon, MachineGlyph, machineShape } from "@/components/icons/excaval-icon";
import { Plate } from "@/components/shared/plate";
import { CategoryIcon } from "@/components/shared/category-icon";
import { EmptyState } from "@/components/shared/empty-state";
import { GroupHeader, ListGroup, ListRow } from "@/components/shared/list";
import { DivergingBars, RankBars } from "@/components/shared/charts/bars";
import { ChartCard } from "@/components/shared/charts/chart-card";
import { DayChart } from "@/components/shared/charts/day-chart";
import { MonthColumns } from "@/components/shared/charts/month-columns";
import { PageShell } from "@/components/layout/page-shell";
import { DebtPanel } from "@/components/layout/hero";
import { machineStatusLabel } from "@/components/shared/status-badge";
import { MACHINE_STATUS_ORDER, MACHINE_STATUS_TOP as TOP } from "@/components/features/machines/status-icon";
import { AvisoItem } from "@/components/features/anotar/aviso-item";
import { usePanel } from "@/components/features/anotar/panel-context";
import { SetupCard } from "@/components/features/avisos/push-settings";
import { useExcavalData } from "@/lib/excaval/data-context";
import { balanceLabel, computeMonth, expenseBreakdown, machineFinancials, payrollStatus, porCobrar, sumAmounts, vencidas } from "@/lib/excaval/aggregates";
import { topAvisos } from "@/lib/excaval/avisos";
import { addDays, capitalize, daysBetween, formatShortDate, monthKey, monthName, payrollPeriodOf, today, todayLabel } from "@/lib/excaval/dates";
import { hourStats, periodRange } from "@/lib/excaval/rendimiento";
import { daySeries, monthSeries } from "@/lib/excaval/resultados";
import { useAvisos, useInvoiceViews } from "@/lib/excaval/use-views";
import { EXPENSE_CAT_META } from "@/lib/excaval/types";
import { formatMoney, formatSigned } from "@/lib/excaval/money";
import { cn, plural } from "@/lib/utils";

/**
 * Inicio (DISENO §10): cuánto te deben y cuánto debes; después, qué atender
 * hoy → cómo va el mes → dónde están las máquinas y cuánto dejan → en qué se fue la plata.
 */
export function DashboardView() {
  const me = useExcavalData((d) => d.me);
  const rawInvoices = useExcavalData((d) => d.invoices);
  const expenses = useExcavalData((d) => d.expenses);
  const machines = useExcavalData((d) => d.machines);
  const clients = useExcavalData((d) => d.clients);
  const payments = useExcavalData((d) => d.payments);
  const payables = useExcavalData((d) => d.payables);
  const payroll = useExcavalData((d) => d.payroll);
  const reviews = useExcavalData((d) => d.reviews);
  const rejections = useExcavalData((d) => d.rejections);
  const maintenance = useExcavalData((d) => d.maintenanceRecords);
  const invoices = useInvoiceViews();
  const avisos = useAvisos();
  const { open } = usePanel();

  const hoy = today();
  const mesKey = monthKey(hoy);
  const mes = computeMonth(mesKey, rawInvoices, payments, expenses);
  const machineFin = machineFinancials(machines, rawInvoices, expenses);
  const gastos = expenseBreakdown(mes.expenses);
  const meses = monthSeries(mesKey, 6, payments, expenses);
  const contador = me.role === "accountant";

  const debes = payables.reduce((a, p) => a + p.remaining, 0);
  // Igual que en Pagos: lo que espera aprobación se cuenta aparte, no como vencido.
  const vencidosMios = payables.filter((p) => p.dueOn < hoy && !p.awaitingApproval);
  const debesVencidos = vencidosMios.length;
  const debesSemana = payables.filter((p) => !p.awaitingApproval && p.dueOn >= hoy && p.dueOn <= addDays(hoy, 7)).length;
  const teDebenVencidas = vencidas(invoices);
  const porAprobar = payables.filter((p) => p.awaitingApproval);
  const esperandoMios = porAprobar.filter((p) => p.createdByMe).length;

  // Lo que espera a un socio y las fallas de máquinas van resumidos en una fila: no se repiten abajo.
  const urgentes = topAvisos(
    avisos.filter((a) => a.group !== "espera" && a.group !== "novedad"),
    hoy
  );
  const novedades = avisos.filter((a) => a.group === "novedad");
  const conNovedad = [...new Set(novedades.map((a) => a.incident!.machineCode))];
  const paradas = novedades.some((a) => a.tone === "danger");
  const enFilas = urgentes.length + novedades.length + avisos.filter((a) => a.group === "espera").length;

  const nomina = sumAmounts(payrollStatus(payroll, expenses, payrollPeriodOf(hoy)).filter((p) => !p.paid));

  const cuentas = (
    <DebtPanel
      lines={[
        {
          label: "Te deben",
          href: "/cobros",
          total: porCobrar(invoices),
          late: porCobrar(invoices.filter((i) => i.overdue)),
          value: formatMoney(porCobrar(invoices)),
          lateText: teDebenVencidas ? plural(teDebenVencidas, "factura vencida", "facturas vencidas") : "Nada vencido",
          tone: "in",
        },
        {
          label: "Debes",
          href: "/pagos",
          total: debes,
          late: vencidosMios.reduce((a, p) => a + p.remaining, 0),
          value: formatMoney(debes),
          lateText:
            [
              debesVencidos ? plural(debesVencidos, "pago vencido", "pagos vencidos") : null,
              porAprobar.length ? `${porAprobar.length} por aprobar` : null,
              !debesVencidos && debesSemana ? `${debesSemana} esta semana` : null,
            ]
              .filter(Boolean)
              .join(", ") || "Nada vencido",
          extra: nomina > 0 ? `Aparte, faltan ${formatMoney(nomina)} de la quincena` : undefined,
          tone: "out",
        },
      ]}
    />
  );
  const rango = periodRange(mesKey, "mes");
  const maquinasMes = machines
    .map((m) => ({ m, s: hourStats(m.code, [], rawInvoices, expenses, rango.start, rango.end) }))
    .filter((r) => r.s.ingresos > 0 || r.s.egresos > 0)
    .sort((a, b) => b.s.neta - a.s.neta);

  // Máquinas con alerta: gastan más de lo que facturan, o llevan más días en taller de lo estimado.
  const alertas = machines.flatMap((m) => {
    const fin = machineFin.find((f) => f.code === m.code);
    const out: { code: string; name: string; reason: string; tab: string }[] = [];
    if (fin && fin.egresos > fin.ingresos && fin.egresos > 0) {
      out.push({ code: m.code, name: m.name, reason: `Gastó ${formatMoney(fin.egresos - fin.ingresos)} más de lo que facturó`, tab: "&mtab=rendimiento" });
    }
    const parada = maintenance.find((r) => r.machineCode === m.code && r.status === "EN_CURSO");
    if (parada) {
      const dias = daysBetween(parada.startDate, hoy);
      if (dias > parada.estimatedDays) {
        const reason = `Lleva ${dias} días en taller (se estimaron ${parada.estimatedDays})`;
        // Una fila por máquina, aunque tenga dos motivos.
        if (out[0]) out[0].reason += `. ${reason}`;
        else out.push({ code: m.code, name: m.name, reason, tab: "" });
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
        href: `/cobros?factura=${p.invoiceId}`,
      };
    }),
    ...expenses.map((e) => ({
      kind: e.cat,
      id: e.id,
      title: e.partyName || e.desc,
      sub: `${EXPENSE_CAT_META[e.cat].label} · ${formatShortDate(e.date)}`,
      amount: e.amount,
      date: e.date,
      href: undefined,
    })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);

  const pendientes = contador ? null : (
    <ListGroup title="Pendientes de hoy">
      {me.role === "owner" && porAprobar.length + reviews.length > 0 ? (
        <ListRow
          onClick={() => open({ kind: "aprobaciones" })}
          leading={<IconBox icon={ClipboardCheck} className="bg-status-available-bg text-status-available-text" />}
          title={[
            porAprobar.length ? `${plural(porAprobar.length, "pago", "pagos")} por aprobar` : null,
            reviews.length ? `${porAprobar.length ? reviews.length : plural(reviews.length, "pago", "pagos")} por revisar` : null,
          ]
            .filter(Boolean)
            .join(" y ")}
          sub={`Suman ${formatMoney([...porAprobar.map((p) => p.remaining), ...reviews.map((r) => r.amount)].reduce((a, n) => a + n, 0))}`}
        />
      ) : null}
      {me.role === "secretary" && rejections.length > 0 ? (
        <ListRow
          href="/pagos"
          leading={<IconBox icon={XCircle} className="bg-status-maintenance-bg text-status-maintenance-text" />}
          title={plural(rejections.length, "pago no aprobado", "pagos no aprobados")}
          sub="Mira el motivo y corrígelo"
        />
      ) : null}
      {me.role === "secretary" && esperandoMios > 0 ? (
        <ListRow
          href="/pagos?f=aprobacion"
          leading={<IconBox icon={ClipboardCheck} className="bg-surface text-ink" />}
          title={`${plural(esperandoMios, "pago tuyo espera", "pagos tuyos esperan")} aprobación`}
          sub="Un socio debe aprobarlos"
        />
      ) : null}
      {novedades.length > 0 ? (
        <ListRow
          {...(conNovedad.length === 1 ? { href: `/maquinas?maquina=${conNovedad[0]}` } : { onClick: () => open({ kind: "avisos" }) })}
          leading={
            <IconBox
              icon={Wrench}
              className={paradas ? "bg-status-maintenance-bg text-status-maintenance-text" : "bg-status-available-bg text-status-available-text"}
            />
          }
          title={`${plural(novedades.length, "falla reportada", "fallas reportadas")} en ${conNovedad.join(", ")}`}
          note={paradas ? "Hay máquina parada" : "Puede trabajar así"}
          noteTone={paradas ? "danger" : "warn"}
        />
      ) : null}
      {urgentes.map((a) => (
        <AvisoItem key={a.key} aviso={a} showAction />
      ))}
      {enFilas === 0 ? (
        <ListRow
          leading={<IconBox icon={CircleCheck} className="bg-status-working-bg text-status-working-text" />}
          title="Todo al día"
          sub="No hay cobros ni pagos vencidos, ni para los próximos 3 días."
        />
      ) : null}
      {avisos.length > enFilas ? (
        <ListRow onClick={() => open({ kind: "avisos" })} title="Ver todos los avisos" className="items-center" />
      ) : null}
    </ListGroup>
  );

  const flota = (
    <section>
      <GroupHeader title="Máquinas" meta={plural(machines.length, "equipo", "equipos")} />
      {machines.length === 0 ? (
        <EmptyState title="Todavía no hay máquinas" text="Aparecerán aquí con su estado." />
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {MACHINE_STATUS_ORDER.map((status) => {
            const list = machines.filter((m) => m.status === status);
            return (
              <Link
                key={status}
                href={`/maquinas?mfilter=${status}`}
                className={cn(
                  "flex min-w-0 flex-col gap-1 rounded-lg border-t-[6px] bg-paper px-3 pt-2 pb-3 shadow-card transition-colors duration-150 hover:bg-surface active:bg-surface-strong",
                  TOP[status]
                )}
              >
                <span className="tabular font-heading text-hero leading-none font-bold text-ink">{list.length}</span>
                <span className="text-meta font-semibold text-ink">{machineStatusLabel(status)}</span>
                <span className="mt-1 flex flex-wrap gap-x-2 gap-y-2.5">
                  {list.map((m) => (
                    <span key={m.code} className="flex flex-col items-center gap-0.5">
                      <MachineGlyph shape={machineShape(m)} className="h-8 w-13" />
                      <Plate>{m.code}</Plate>
                    </span>
                  ))}
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );

  const verMas = (href: string, label: string, texto = "Ver más") => (
    <Link
      href={href}
      aria-label={label}
      className="-my-2 -mr-2 flex min-h-12 shrink-0 items-center gap-0.5 rounded-md px-2 text-meta font-semibold text-text underline-offset-4 hover:underline"
    >
      {texto} <ChevronRight aria-hidden className="h-5 w-5" />
    </Link>
  );

  return (
    <PageShell title="Inicio" subtitle={todayLabel(hoy)} shortSubtitle={todayLabel(hoy).split(" de ")[0]}>
      {cuentas}
      <nav aria-label="Otras pantallas" className={cn("grid gap-2 lg:hidden", contador ? "grid-cols-2" : "grid-cols-3")}>
        {ATAJOS.filter((a) => !contador || !a.writeOnly).map(({ href, label, icon }) => (
          <Link
            key={href}
            href={href}
            className="flex min-h-18 flex-col items-center justify-center gap-1.5 rounded-lg bg-paper px-2 py-3 text-meta font-medium text-ink shadow-card transition-colors duration-150 hover:bg-surface active:bg-surface-strong"
          >
            <ExcavalIcon name={icon} className="h-7 w-7" />
            {label}
          </Link>
        ))}
      </nav>
      <div className="board">
        {pendientes}
        <ChartCard dark title={`Cómo va ${monthName(mesKey)}`} action={verMas("/resumen", "Ver más: resultados del mes")}>
          {mes.entro === 0 && mes.salio === 0 ? (
            <p className="text-body text-text-2">Todavía no hay movimientos este mes.</p>
          ) : (
            <>
              <p className="tabular text-hero leading-none font-bold text-accent-500">{formatSigned(mes.balance)}</p>
              <p className="mb-4 text-meta text-text-3">{balanceLabel(mes)}. No es el saldo del banco.</p>
              <DayChart series={daySeries(mesKey, hoy, payments, expenses)} />
            </>
          )}
        </ChartCard>
        {flota}
        {maquinasMes.length > 0 ? (
          <ChartCard title={`Qué dejó cada máquina en ${monthName(mesKey)}`} action={verMas("/resumen?ver=maquinas", "Ver más: resultados de las máquinas")}>
            <DivergingBars
              items={maquinasMes.map(({ m, s }) => ({
                key: m.code,
                href: `/maquinas?maquina=${m.code}&mtab=rendimiento`,
                leading: <Plate>{m.code}</Plate>,
                title: m.name,
                amount: s.neta,
                value: formatSigned(s.neta),
              }))}
            />
          </ChartCard>
        ) : null}
        {alertas.length > 0 ? (
          <ListGroup title="Máquinas con alerta">
            {alertas.map((a) => (
              <ListRow
                key={`${a.code}-${a.reason}`}
                href={`/maquinas?maquina=${a.code}${a.tab}`}
                leading={<Plate className="mt-0.5">{a.code}</Plate>}
                title={a.name}
                note={a.reason}
                noteTone="danger"
              />
            ))}
          </ListGroup>
        ) : null}
        {gastos.length > 0 ? (
          <ChartCard title="A dónde se fue la plata" action={verMas(`/resumen`, "Ver más: en qué se fue la plata")}>
            <RankBars
              tone="out"
              items={gastos.map((g) => ({
                key: g.cat,
                href: g.cat === "SUELDO" ? "/pagos?tab=nomina" : `/pagos?tab=gastos&cat=${g.cat}`,
                icon: <CategoryIcon kind={g.cat} className="h-10 w-10" />,
                label: g.label,
                amount: g.amount,
                value: formatMoney(g.amount),
                note: `${g.pct}%`,
              }))}
            />
          </ChartCard>
        ) : null}
        {meses.length > 0 ? (
          <ChartCard title="Entró y salió, mes a mes">
            <MonthColumns months={meses} />
          </ChartCard>
        ) : null}
        <ListGroup title="Últimos movimientos">
          {movements.map((m) => (
            <ListRow
              key={m.id}
              href={m.href}
              onClick={m.href ? undefined : () => open({ kind: "gasto-ver", expenseId: m.id })}
              leading={<CategoryIcon kind={m.kind} />}
              title={m.title}
              sub={m.sub}
              amount={formatSigned(m.kind === "income" ? m.amount : -m.amount)}
              amountClassName={m.kind === "income" ? "text-status-working-text" : undefined}
            />
          ))}
          {movements.length === 0 ? <ListRow title="Todavía no hay movimientos" sub={`${capitalize(monthName(mesKey))} empieza en blanco.`} /> : null}
        </ListGroup>
        <SetupCard />
      </div>
    </PageShell>
  );
}

const ATAJOS = [
  { href: "/resumen", label: "Resultados", icon: "resultados", writeOnly: false },
  { href: "/clientes", label: "Clientes", icon: "clientes", writeOnly: false },
  { href: "/presupuesto", label: "Cotizar", icon: "cotizar", writeOnly: true },
] as const;

function IconBox({ icon: Icon, className }: { icon: typeof CircleCheck; className: string }) {
  return (
    <span aria-hidden className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-md", className)}>
      <Icon className="h-5 w-5" strokeWidth={2} />
    </span>
  );
}
