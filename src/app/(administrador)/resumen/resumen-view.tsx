"use client";

import { useState } from "react";
import { AlertTriangle, Check, ChevronDown, Clock3, Download, FolderArchive, Lock, LockOpen, Printer } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { Sign } from "@/components/layout/sign";
import { CategoryIcon } from "@/components/shared/category-icon";
import { FactList } from "@/components/shared/detail";
import { ListGroup, ListRow } from "@/components/shared/list";
import { MonthStepper } from "@/components/shared/month-stepper";
import { Segmented } from "@/components/shared/segmented";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { Button, buttonVariants } from "@/components/ui/button";
import { usePanel } from "@/components/features/anotar/panel-context";
import { showActionToast } from "@/components/layout/action-toast";
import { useExcavalData } from "@/lib/excaval/data-context";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { balanceLabel, computeMonth, payrollStatus, porCobrar, sumAmounts } from "@/lib/excaval/aggregates";
import { capitalize, formatLongDate, formatShortDate, monthKey, monthName, parseMonth, shiftMonth, today } from "@/lib/excaval/dates";
import { formatMoney, formatSigned } from "@/lib/excaval/money";
import { useInvoiceViews } from "@/lib/excaval/use-views";
import { EXPENSE_CAT_META, type Expense, type ExpenseCat } from "@/lib/excaval/types";
import { useUrlParams } from "@/lib/excaval/use-url-params";
import { cn, plural } from "@/lib/utils";

type Filtro = "todos" | "entradas" | "salidas";

const bogotaDay = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota", year: "numeric", month: "2-digit", day: "2-digit" });
const fecha = (ts: string) => formatLongDate(bogotaDay.format(new Date(ts)));

/** Categoría, concepto y placa, sin repetir lo que otro ya dice ("Parqueadero · EX-01", no "Parqueadero · Parqueadero · EX-01 · EX-01"). */
function detalleGasto(e: Expense): string {
  const label = EXPENSE_CAT_META[e.cat].label;
  const concepto = e.partyName ? e.desc : "";
  const partes = concepto.startsWith(label) ? [concepto] : [label, concepto];
  if (e.machine !== "—" && !partes.join(" ").includes(e.machine) && !e.desc.includes(e.machine)) partes.push(e.machine);
  return partes.filter(Boolean).join(" · ");
}

/** Resumen mensual (agy Fase 4 §2–4): para el contador, imprimible y con descargas. */
export function ResumenView() {
  const { params, set } = useUrlParams("/resumen");
  const hoy = today();
  const actual = monthKey(hoy);
  const mes = parseMonth(params.get("mes"), actual);
  const label = `${capitalize(monthName(mes))} ${mes.slice(0, 4)}`;
  const mesNombre = monthName(mes);

  const me = useExcavalData((d) => d.me);
  const rawInvoices = useExcavalData((d) => d.invoices);
  const payments = useExcavalData((d) => d.payments);
  const expenses = useExcavalData((d) => d.expenses);
  const payroll = useExcavalData((d) => d.payroll);
  const payables = useExcavalData((d) => d.payables);
  const clients = useExcavalData((d) => d.clients);
  const attachments = useExcavalData((d) => d.attachments);
  const closures = useExcavalData((d) => d.closures);
  const invoices = useInvoiceViews();
  const actions = useExcavalActions();
  const { open } = usePanel();
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [verTodos, setVerTodos] = useState(false);
  const [nominaAbierta, setNominaAbierta] = useState(false);
  const [confirmando, setConfirmando] = useState(false);

  const m = computeMonth(mes, rawInvoices, payments, expenses);
  const closure = closures.find((c) => c.month === mes);
  const cerrado = !!closure && !closure.reopenedAt;
  const terminado = mes < actual;
  const estado = mes === actual ? "curso" : cerrado ? "cerrado" : "abierto";

  const setMes = (next: string) => set({ mes: next === actual ? null : next });

  // ── Pendientes del mes ──
  const gastosMes = m.expenses;
  const sinSoporte = gastosMes.filter((e) => !e.photo && e.cat !== "SUELDO");
  const porRevisar = gastosMes.filter((e) => e.needsReview);
  const porAprobar = payables.filter((p) => p.awaitingApproval && monthKey(p.dueOn) === mes);

  // ── Facturación y cartera ──
  const facturasMes = rawInvoices.filter((i) => monthKey(i.issuedOn) === mes);
  const pagosMes = payments.filter((p) => monthKey(p.date) === mes);
  const cartera = porCobrar(invoices);
  const conSaldo = invoices.filter((i) => i.remaining > 0).length;

  // ── Salidas por categoría ──
  const porCategoria = (Object.keys(EXPENSE_CAT_META) as ExpenseCat[])
    .map((cat) => {
      const items = gastosMes.filter((e) => e.cat === cat);
      return { cat, count: items.length, amount: sumAmounts(items) };
    })
    .filter((c) => c.count > 0)
    .sort((a, b) => b.amount - a.amount);

  // ── Nómina ──
  const q1 = payrollStatus(payroll, expenses, `${mes}-Q1`);
  const q2 = payrollStatus(payroll, expenses, `${mes}-Q2`);
  const pagadoQ = (q: typeof q1) => q.filter((p) => p.paid).reduce((a, p) => a + p.amount, 0);

  // ── Movimientos ──
  const clientName = new Map(clients.map((c) => [c.id, c.name]));
  const invoiceById = new Map(rawInvoices.map((i) => [i.id, i]));
  const movimientos = [
    ...pagosMes.map((p) => {
      const inv = invoiceById.get(p.invoiceId);
      return {
        key: p.id,
        kind: "entrada" as const,
        date: p.date,
        who: inv ? (clientName.get(inv.clientId) ?? "Cliente") : "Cobro",
        what: inv ? `Factura ${inv.reference} · ${inv.concept}` : "Cobro",
        amount: p.amount,
        sinSoporte: false,
        href: `/cobros?factura=${p.invoiceId}`,
      };
    }),
    ...gastosMes.map((e) => ({
      key: e.id,
      kind: "salida" as const,
      date: e.date,
      who: e.partyName || e.desc,
      what: detalleGasto(e),
      amount: e.amount,
      sinSoporte: !e.photo && e.cat !== "SUELDO",
      expenseId: e.id,
    })),
  ]
    .filter((x) => filtro === "todos" || (filtro === "entradas" ? x.kind === "entrada" : x.kind === "salida"))
    .sort((a, b) => b.date.localeCompare(a.date));
  const totalMov = pagosMes.length + gastosMes.length;
  const soportesMes = new Set(
    [...pagosMes.map((p) => p.invoiceId), ...gastosMes.map((e) => e.obligationId)].filter((id) =>
      attachments.some((a) => a.obligationId === id)
    )
  ).size;

  const vacio = totalMov === 0 && facturasMes.length === 0;
  const frase = m.entro === 0 && m.salio === 0 ? `${label}, sin movimientos` : balanceLabel(m);
  const estadoMes =
    estado === "curso"
      ? ({ tone: "available", icon: Clock3, text: "En curso" } as const)
      : estado === "cerrado"
        ? ({ tone: "working", icon: Lock, text: "Mes cerrado" } as const)
        : ({ tone: "off", icon: LockOpen, text: "Abierto" } as const);
  const visibles = verTodos ? movimientos.length : 10;

  const descargas = vacio ? null : (
    <section className="print:hidden">
      <h2 className="mb-2 px-1 text-section font-bold text-ink">Descargar {mesNombre}</h2>
      <div className="grid gap-2 sm:grid-cols-2">
        <a
          href={`/api/exportar?mes=${mes}&tipo=csv`}
          onClick={() => showActionToast(`Descargando los movimientos de ${mesNombre}.`)}
          className={cn(buttonVariants({ variant: me.role === "accountant" ? "default" : "outline" }))}
        >
          <Download aria-hidden /> Movimientos en Excel
        </a>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            showActionToast("Elige Guardar como PDF en la pantalla de impresión.");
            setTimeout(() => window.print(), 300);
          }}
        >
          <Printer aria-hidden /> Imprimir o PDF
        </Button>
        {soportesMes > 0 ? (
          <a
            href={`/api/exportar?mes=${mes}&tipo=zip`}
            onClick={() => showActionToast("Preparando las fotos. Puede tardar un poco.")}
            className={cn(buttonVariants({ variant: "outline" }), "sm:col-span-2")}
          >
            <FolderArchive aria-hidden /> Fotos de los recibos ({soportesMes})
          </a>
        ) : null}
      </div>
      {soportesMes === 0 ? <p className="mt-2 px-1 text-meta text-text-2">Este mes no tiene fotos de recibos.</p> : null}
    </section>
  );

  const pendientes =
    sinSoporte.length + porRevisar.length + porAprobar.length > 0 ? (
      <ListGroup title={`Falta por revisar en ${mesNombre}`}>
        {sinSoporte.length ? (
          <ListRow
            href={`/pagos?tab=gastos&cat=sin-soporte&mes=${mes}`}
            title={`${plural(sinSoporte.length, "gasto", "gastos")} sin foto del recibo`}
            amount={formatMoney(sumAmounts(sinSoporte))}
            className="items-center"
          />
        ) : null}
        {porRevisar.length ? (
          <ListRow
            onClick={me.role === "owner" ? () => open({ kind: "aprobaciones" }) : undefined}
            title={`${plural(porRevisar.length, "pago", "pagos")} de la secretaria por revisar`}
            className="items-center"
          />
        ) : null}
        {porAprobar.length ? (
          <ListRow
            onClick={me.role === "owner" ? () => open({ kind: "aprobaciones" }) : undefined}
            title={`${plural(porAprobar.length, "pago", "pagos")} por aprobar`}
            sub={`Vencen en ${mesNombre}`}
            amount={formatMoney(porAprobar.reduce((a, p) => a + p.remaining, 0))}
            className="items-center"
          />
        ) : null}
      </ListGroup>
    ) : null;

  const facturacion = (
    <ListGroup title="Facturas">
      <ListRow title={`Facturado en ${mesNombre}`} sub={plural(facturasMes.length, "factura nueva", "facturas nuevas")} amount={formatMoney(m.facturado)} />
      <ListRow title={`Cobrado en ${mesNombre}`} sub={plural(pagosMes.length, "pago recibido", "pagos recibidos")} amount={formatMoney(m.entro)} />
      <ListRow href="/cobros" title="Te deben hoy" sub={`${plural(conSaldo, "factura", "facturas")} con saldo`} amount={formatMoney(cartera)} />
    </ListGroup>
  );

  const salidas =
    porCategoria.length === 0 ? null : (
      <ListGroup title="En qué se gastó" meta={formatMoney(m.salio)}>
        {porCategoria.map((c) => (
          <ListRow
            key={c.cat}
            href={c.cat === "SUELDO" ? `/pagos?tab=nomina&q=${mes}-${q2.some((p) => p.paid) ? "Q2" : "Q1"}` : `/pagos?tab=gastos&mes=${mes}&cat=${c.cat}`}
            leading={<CategoryIcon kind={c.cat} className="print:hidden" />}
            title={EXPENSE_CAT_META[c.cat].label}
            sub={`${plural(c.count, "registro", "registros")}, ${m.salio > 0 ? Math.round((c.amount / m.salio) * 100) : 0}%`}
            amount={formatMoney(c.amount)}
          />
        ))}
      </ListGroup>
    );

  const nomina =
    payroll.length === 0 ? null : (
      <ListGroup title="Nómina" meta={formatMoney(pagadoQ(q1) + pagadoQ(q2))}>
        {[
          { t: "Primera quincena", q: q1 },
          { t: "Segunda quincena", q: q2 },
        ].map(({ t, q }) => (
          <ListRow key={t} title={t} sub={`Pagados ${q.filter((p) => p.paid).length} de ${q.length}`} amount={formatMoney(pagadoQ(q))} />
        ))}
        <li className="print:hidden">
          <button
            type="button"
            aria-expanded={nominaAbierta}
            onClick={() => setNominaAbierta((v) => !v)}
            className="focus-inset flex min-h-14 w-full items-center justify-between px-4 text-body font-semibold text-ink hover:bg-surface"
          >
            Ver por operario
            <ChevronDown aria-hidden className={cn("h-5 w-5 transition-transform duration-150", nominaAbierta && "rotate-180")} />
          </button>
        </li>
        {payroll.map((p) => {
          const pagado = [q1, q2].map((q) => (q.find((x) => x.id === p.id)?.paid ? p.amount : 0));
          return (
            <ListRow
              key={p.id}
              itemClassName={nominaAbierta ? undefined : "hidden print:list-item"}
              title={p.name}
              sub={`Primera: ${pagado[0] ? "pagada" : "sin pagar"}. Segunda: ${pagado[1] ? "pagada" : "sin pagar"}.`}
              amount={formatMoney(pagado[0] + pagado[1])}
            />
          );
        })}
      </ListGroup>
    );

  const movs =
    totalMov === 0 ? null : (
      <section className="flex flex-col gap-3">
        <h2 className="break-after-avoid px-1 text-section font-bold text-ink">Todo lo que se movió en {mesNombre}</h2>
        <div className="print:hidden">
          <Segmented
            label="Filtrar movimientos"
            value={filtro}
            onChange={(v) => setFiltro(v as Filtro)}
            options={[
              { value: "todos", label: "Todo" },
              { value: "entradas", label: "Entró" },
              { value: "salidas", label: "Salió" },
            ]}
          />
        </div>
        <ListGroup>
          {movimientos.map((x, i) => (
            <ListRow
              key={x.key}
              itemClassName={i >= visibles ? "hidden print:list-item" : undefined}
              href={"href" in x ? x.href : undefined}
              onClick={"expenseId" in x ? () => open({ kind: "gasto-ver", expenseId: x.expenseId }) : undefined}
              title={x.who}
              sub={x.what}
              note={x.sinSoporte ? `${capitalize(formatShortDate(x.date))}, sin foto del recibo` : capitalize(formatShortDate(x.date))}
              noteTone={x.sinSoporte ? "danger" : "plain"}
              amount={formatSigned(x.kind === "entrada" ? x.amount : -x.amount)}
              amountClassName={x.kind === "entrada" ? "text-status-working-text" : undefined}
            />
          ))}
          {movimientos.length > visibles ? (
            <li className="print:hidden">
              <button
                type="button"
                onClick={() => setVerTodos(true)}
                className="focus-inset min-h-14 w-full px-4 text-left text-body font-semibold text-ink underline underline-offset-4 hover:bg-surface"
              >
                Ver los {movimientos.length} movimientos
              </button>
            </li>
          ) : null}
        </ListGroup>
      </section>
    );

  const cierre = (() => {
    if (estado === "curso") {
      return me.role === "owner" ? (
        <section id="cierre-de-mes" className="flex items-start gap-3 rounded-lg bg-paper p-4 print:hidden">
          <Clock3 aria-hidden className="h-6 w-6 shrink-0" />
          <div>
            <h2 className="text-section font-bold text-ink">Cierre de {mesNombre}</h2>
            <p className="text-body text-text-2">Podrás cerrar {mesNombre} a partir del 1 de {monthName(shiftMonth(mes, 1))}.</p>
          </div>
        </section>
      ) : null;
    }
    if (cerrado && closure) {
      return (
        <section id="cierre-de-mes" className="flex flex-col gap-2 rounded-lg bg-status-working-bg p-4">
          <h2 className="flex items-center gap-2 text-section font-bold text-ink">
            <Lock aria-hidden className="h-5 w-5" /> {label} está cerrado
          </h2>
          <p className="text-body text-ink">
            Cerrado por {closure.closedBy} el {fecha(closure.closedAt)}.
          </p>
          <p className="text-meta text-text-2">No se pueden agregar ni modificar movimientos con fecha de este mes.</p>
          {me.role === "owner" ? (
            <Button type="button" variant="outline" className="self-start print:hidden" onClick={() => open({ kind: "reabrir", month: mes, label })}>
              <LockOpen aria-hidden /> Reabrir {label}
            </Button>
          ) : null}
        </section>
      );
    }
    if (me.role !== "owner" || !terminado) return null;
    const bloqueado = porRevisar.length > 0;
    return (
      <section id="cierre-de-mes" className="flex flex-col gap-3 rounded-lg bg-paper p-4 print:hidden">
        <h2 className="text-section font-bold text-ink">Cerrar {label}</h2>
        <p className="text-body text-ink">
          Entró {formatMoney(m.entro)}, salió {formatMoney(m.salio)} en {totalMov} movimientos.
        </p>
        {closure?.reopenedAt ? (
          <p className="text-meta text-text-2">
            Reabierto por {closure.reopenedBy} el {fecha(closure.reopenedAt)}: {closure.reopenReason}
          </p>
        ) : null}
        {bloqueado ? (
          <div className="flex flex-col gap-3 rounded-lg bg-status-available-bg p-4">
            <p className="text-body text-ink">
              Antes de cerrar, revisa {plural(porRevisar.length, "pago", "pagos")} de la secretaria.
            </p>
            <Button type="button" onClick={() => open({ kind: "aprobaciones" })}>
              Revisar pagos
            </Button>
          </div>
        ) : sinSoporte.length ? (
          <p className="flex items-start gap-2 text-body text-ink">
            <AlertTriangle aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-status-maintenance-text" />
            {plural(sinSoporte.length, "gasto sigue", "gastos siguen")} sin foto del recibo. Puedes cerrar igual.
          </p>
        ) : (
          <p className="flex items-center gap-2 text-body font-semibold text-status-working-text">
            <Check aria-hidden className="h-5 w-5" /> Todo listo para cerrar.
          </p>
        )}
        <p className="text-meta text-text-2">Al cerrar el mes, nadie podrá agregar ni cambiar movimientos con fecha de {mesNombre}.</p>
        {confirmando ? (
          <div className="flex flex-col gap-2 border-t border-divider pt-3">
            <p className="text-section font-bold text-ink">¿Cerrar {label}?</p>
            <p className="text-body text-ink">Nadie podrá anotar ni anular pagos en {mesNombre} hasta que un socio lo reabra.</p>
            <div className="flex flex-col-reverse gap-2 sm:grid sm:grid-cols-2">
              <Button type="button" variant="outline" className="min-h-14" onClick={() => setConfirmando(false)}>
                Cancelar
              </Button>
              <Button type="button" size="lg" onClick={() => void actions.closeMonth(mes, label, () => setConfirmando(false))}>
                Sí, cerrar {label}
              </Button>
            </div>
          </div>
        ) : (
          <Button type="button" size="lg" disabled={bloqueado} onClick={() => setConfirmando(true)}>
            <Lock aria-hidden /> Cerrar {label}
          </Button>
        )}
      </section>
    );
  })();

  return (
    <PageShell
      title="Resumen"
      sign={
        <Sign
          label={frase}
          value={formatSigned(m.balance)}
          rows={[
            { label: "Entró", value: formatMoney(m.entro) },
            { label: "Salió", value: formatMoney(m.salio) },
          ]}
        />
      }
    >
      <div className="hidden print:block">
        <p className="text-figure font-bold">EXCAVAL, resumen de {mesNombre} de {mes.slice(0, 4)}</p>
        <p className="text-meta">
          {cerrado && closure ? `Mes cerrado por ${closure.closedBy} el ${fecha(closure.closedAt)}` : "Borrador: mes abierto"}. Generado el{" "}
          {formatLongDate(hoy)} por {me.name}.
        </p>
        <FactList
          items={[
            { label: "Entró", value: formatMoney(m.entro) },
            { label: "Salió", value: formatMoney(m.salio) },
            { label: frase, value: formatSigned(m.balance) },
          ]}
        />
      </div>
      <MonthStepper
        label={
          <>
            {label}
            <StatusBadge tone={estadoMes.tone} icon={estadoMes.icon}>
              {estadoMes.text}
            </StatusBadge>
          </>
        }
        prevLabel="Mes anterior"
        nextLabel="Mes siguiente"
        onPrev={() => setMes(shiftMonth(mes, -1))}
        onNext={() => setMes(shiftMonth(mes, 1))}
        nextDisabled={mes >= actual}
      />
      {estado === "abierto" && me.role === "owner" ? (
        <a href="#cierre-de-mes" className="-my-3 inline-flex min-h-12 items-center px-1 text-body font-semibold underline underline-offset-4 print:hidden">
          {capitalize(mesNombre)} ya terminó. Ciérralo cuando esté revisado.
        </a>
      ) : null}
      {vacio ? (
        <EmptyState title={`No hay movimientos en ${label}`} text="Todavía no se anotaron cobros ni gastos en este mes." />
      ) : (
        <div className="flex flex-col gap-6 lg:grid lg:grid-cols-2 lg:items-start print:flex">
          <div className="flex flex-col gap-6">
            {me.role === "accountant" ? descargas : null}
            {pendientes}
            {facturacion}
            {salidas}
            {nomina}
          </div>
          <div className="flex flex-col gap-6">
            {movs}
            {me.role === "accountant" ? null : descargas}
          </div>
        </div>
      )}
      <p className="px-1 text-meta text-text-2">Cuenta solo la plata que entró o salió en {mesNombre}. No es el saldo del banco.</p>
      {cierre}
    </PageShell>
  );
}
