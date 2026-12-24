"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown, ChevronRight, CircleCheck, ClipboardCheck, Wrench, XCircle } from "lucide-react";
import { Plate } from "@/components/shared/plate";
import { CategoryIcon } from "@/components/shared/category-icon";
import { SectionLabel } from "@/components/shared/section-label";
import { ListGroup, ListRow } from "@/components/shared/list";
import { Button } from "@/components/ui/button";
import { BalanceChart } from "@/components/features/dashboard/balance-chart";
import { MachineProfitChart } from "@/components/features/dashboard/machine-profit-chart";
import { MonthCard } from "@/components/features/dashboard/month-card";
import { ExpenseBreakdown } from "@/components/features/expenses/expense-breakdown";
import { PageShell } from "@/components/layout/page-shell";
import { Sign } from "@/components/layout/sign";
import { machineStatusLabel } from "@/components/shared/status-badge";
import { MACHINE_STATUS_ORDER, StatusIcon } from "@/components/features/machines/status-icon";
import { AvisoItem } from "@/components/features/anotar/aviso-item";
import { usePanel } from "@/components/features/anotar/panel-context";
import { SetupCard } from "@/components/features/avisos/push-settings";
import { useExcavalData } from "@/lib/excaval/data-context";
import {
  computeMonth,
  expenseBreakdown,
  machineFinancials,
  monthHistory,
  porCobrar,
  vencidas,
} from "@/lib/excaval/aggregates";
import { topAvisos } from "@/lib/excaval/avisos";
import { addDays, capitalize, daysBetween, formatShortDate, monthKey, monthName, today } from "@/lib/excaval/dates";
import { useAvisos, useInvoiceViews } from "@/lib/excaval/use-views";
import { EXPENSE_CAT_META } from "@/lib/excaval/types";
import { formatMoney, formatSigned } from "@/lib/excaval/money";
import { cn, plural } from "@/lib/utils";

/**
 * Inicio (DISENO §10): el letrero dice cuánto te deben y cuánto debes; después,
 * qué atender hoy → cómo va el mes → dónde están las máquinas → gráficas.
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
  const rejections = useExcavalData((d) => d.rejections);
  const maintenance = useExcavalData((d) => d.maintenanceRecords);
  const invoices = useInvoiceViews();
  const avisos = useAvisos();
  const { open } = usePanel();
  const [graficas, setGraficas] = useState(false);

  const hoy = today();
  const mesKey = monthKey(hoy);
  const mes = computeMonth(mesKey, rawInvoices, payments, expenses);
  const machineFin = machineFinancials(machines, rawInvoices, expenses);
  const contador = me.role === "accountant";

  const debes = payables.reduce((a, p) => a + p.remaining, 0);
  const debesVencidos = payables.filter((p) => p.dueOn < hoy).length;
  const debesSemana = payables.filter((p) => p.dueOn >= hoy && p.dueOn <= addDays(hoy, 7)).length;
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

  const teDebenRow = {
    label: "Te deben",
    value: formatMoney(porCobrar(invoices)),
    sub: teDebenVencidas ? plural(teDebenVencidas, "factura vencida", "facturas vencidas") : "Nada vencido",
    href: "/cobros",
  };
  const debesRow = {
    label: "Debes",
    value: formatMoney(debes),
    sub: debesVencidos
      ? plural(debesVencidos, "pago vencido", "pagos vencidos")
      : debesSemana
        ? `${plural(debesSemana, "pago", "pagos")} esta semana`
        : "Nada vencido",
    href: "/pagos",
  };
  const sign = contador ? (
    <Sign
      label={`Balance de ${monthName(mesKey)}`}
      value={formatSigned(mes.balance)}
      sub="Lo que entró menos lo que salió"
      href="/resumen"
      rows={[teDebenRow, debesRow]}
    />
  ) : (
    <Sign {...teDebenRow} rows={[debesRow]} />
  );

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
          leading={<IconBox icon={ClipboardCheck} className="bg-accent-500 text-ink" />}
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
          note={paradas ? "Hay máquina parada" : "Sigue trabajando"}
          noteTone={paradas ? "danger" : "warn"}
        />
      ) : null}
      {urgentes.map((a, i) => (
        <AvisoItem key={a.key} aviso={a} showAction={i === 0} />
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
    <ListGroup title="Máquinas" meta={plural(machines.length, "equipo", "equipos")}>
      {MACHINE_STATUS_ORDER.map((status) => {
        const list = machines.filter((m) => m.status === status);
        if (list.length === 0) return null;
        return (
          <ListRow
            key={status}
            href={`/maquinas?mfilter=${status}`}
            leading={<StatusIcon status={status} />}
            title={`${list.length} ${machineStatusLabel(status).toLowerCase()}${status === "AVAILABLE" && list.length !== 1 ? "s" : ""}`}
            note={
              <span className="mt-1 flex flex-wrap gap-1.5">
                {list.map((m) => (
                  <Plate key={m.code}>{m.code}</Plate>
                ))}
              </span>
            }
          />
        );
      })}
      {machines.length === 0 ? <ListRow title="Todavía no hay máquinas" sub="Aparecerán aquí con su estado." /> : null}
    </ListGroup>
  );

  return (
    <PageShell title="Inicio" sign={sign}>
      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[1.1fr_1fr] lg:items-start">
        <div className="flex min-w-0 flex-col gap-6">
          {pendientes}
          <div className="lg:hidden">
            <MonthCard mes={mes} />
          </div>
          {flota}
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
          <SetupCard />
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <div className="hidden lg:block">
            <MonthCard mes={mes} />
          </div>
          {contador ? null : (
            <Button type="button" variant="outline" className="w-full lg:hidden" aria-expanded={graficas} onClick={() => setGraficas((v) => !v)}>
              {graficas ? "Ocultar gráficas" : "Ver gráficas y últimos movimientos"}
              <ChevronDown aria-hidden className={cn("transition-transform duration-150", graficas && "rotate-180")} />
            </Button>
          )}
          <div className={cn("flex flex-col gap-6", !graficas && !contador && "hidden lg:flex")}>
            <div className="rounded-lg bg-paper p-4">
              <BalanceChart months={monthHistory(hoy, 6, payments, expenses)} height={150} />
            </div>
            <div className="rounded-lg bg-paper p-4">
              <SectionLabel>A dónde se fue la plata en {monthName(mesKey)}</SectionLabel>
              <ExpenseBreakdown items={expenseBreakdown(mes.expenses)} className="mt-3" />
            </div>
            <div className="rounded-lg bg-paper p-4">
              <MachineProfitChart data={machineFin} />
            </div>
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
            <Link
              href="/resumen"
              className="flex min-h-12 items-center justify-center gap-1 text-body font-semibold text-ink underline underline-offset-4"
            >
              Ver el resumen del mes <ChevronRight aria-hidden className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </div>
    </PageShell>
  );
}

function IconBox({ icon: Icon, className }: { icon: typeof CircleCheck; className: string }) {
  return (
    <span aria-hidden className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-md", className)}>
      <Icon className="h-5 w-5" strokeWidth={2} />
    </span>
  );
}
