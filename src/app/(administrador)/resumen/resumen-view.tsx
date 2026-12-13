"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  Download,
  FolderArchive,
  Lock,
  LockOpen,
  Printer,
} from "lucide-react";
import { MobileHeader } from "@/components/layout/mobile-header";
import { DesktopTopbar } from "@/components/layout/desktop-topbar";
import { Blueprint } from "@/components/shared/blueprint";
import { CategoryIcon } from "@/components/shared/category-icon";
import { Money } from "@/components/shared/money";
import { Segmented } from "@/components/shared/segmented";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { Button, buttonVariants } from "@/components/ui/button";
import { usePanel } from "@/components/features/anotar/panel-context";
import { ViewSupportButton } from "@/components/features/anotar/support-buttons";
import { showActionToast } from "@/components/layout/action-toast";
import { useExcavalData } from "@/lib/excaval/data-context";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { computeMonth, payrollStatus, porCobrar, sumAmounts } from "@/lib/excaval/aggregates";
import { capitalize, formatLongDate, formatShortDate, monthKey, monthName, shiftMonth, today } from "@/lib/excaval/dates";
import { formatMoney } from "@/lib/excaval/money";
import { useInvoiceViews } from "@/lib/excaval/use-views";
import { EXPENSE_CAT_META, type ExpenseCat } from "@/lib/excaval/types";
import { cn } from "@/lib/utils";

type Filtro = "todos" | "entradas" | "salidas";

const bogotaDay = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota", year: "numeric", month: "2-digit", day: "2-digit" });
const fecha = (ts: string) => formatLongDate(bogotaDay.format(new Date(ts)));

/** Resumen mensual (agy Fase 4 §2–4): para el contador, imprimible y con descargas. */
export function ResumenView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const hoy = today();
  const actual = monthKey(hoy);
  const pedido = searchParams.get("mes");
  const mes = pedido && /^\d{4}-\d{2}$/.test(pedido) && pedido <= actual ? pedido : actual;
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

  function setMes(next: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (next === actual) params.delete("mes");
    else params.set("mes", next);
    router.push(params.size ? `/resumen?${params}` : "/resumen");
  }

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
        obligationId: p.invoiceId,
        photo: inv?.photo ?? false,
      };
    }),
    ...gastosMes.map((e) => ({
      key: e.id,
      kind: "salida" as const,
      date: e.date,
      who: e.partyName || e.desc,
      what: `${EXPENSE_CAT_META[e.cat].label}${e.partyName ? ` · ${e.desc}` : ""}${e.machine !== "—" ? ` · ${e.machine}` : ""}`,
      amount: e.amount,
      obligationId: e.obligationId,
      photo: e.photo,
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
  const Mes = capitalize(mesNombre);
  const balanceLabel =
    m.entro === 0 && m.salio === 0
      ? `${label}: todavía no hay movimientos`
      : m.balance > 0
        ? `${label}: entró más de lo que salió`
        : m.balance < 0
          ? `${label}: salió más de lo que entró`
          : `${label}: entró lo mismo que salió`;

  const selector = (
    <div className="flex items-center justify-between gap-2 border border-divider print:hidden">
      <Button type="button" variant="ghost" size="icon" aria-label="Mes anterior" onClick={() => setMes(shiftMonth(mes, -1))}>
        <ChevronLeft aria-hidden />
      </Button>
      <span className="flex flex-wrap items-center justify-center gap-2 text-body font-semibold text-ink">
        {label}
        {estado === "curso" ? (
          <StatusBadge tone="available" icon={Clock3}>
            En curso
          </StatusBadge>
        ) : estado === "cerrado" ? (
          <StatusBadge tone="working" icon={Lock}>
            Mes cerrado
          </StatusBadge>
        ) : (
          <StatusBadge tone="off" icon={LockOpen}>
            Abierto
          </StatusBadge>
        )}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Mes siguiente"
        disabled={mes >= actual}
        onClick={() => setMes(shiftMonth(mes, 1))}
      >
        <ChevronRight aria-hidden />
      </Button>
    </div>
  );

  const descargas = vacio ? null : (
    <div className="flex flex-col gap-2 print:hidden sm:grid sm:grid-cols-3">
      <a
        href={`/api/exportar?mes=${mes}&tipo=csv`}
        onClick={() => showActionToast(`Descargando EXCAVAL-movimientos-${mes}.csv.`)}
        className={cn(buttonVariants({ variant: me.role === "accountant" ? "default" : "outline" }))}
      >
        <Download aria-hidden /> Descargar Excel
      </a>
      {soportesMes > 0 ? (
        <a
          href={`/api/exportar?mes=${mes}&tipo=zip`}
          onClick={() => showActionToast(`Preparando EXCAVAL-soportes-${mes}.zip. Puede tardar un poco.`)}
          className={cn(buttonVariants({ variant: "outline" }))}
        >
          <FolderArchive aria-hidden /> Descargar soportes ({soportesMes})
        </a>
      ) : (
        <p className="flex min-h-12 items-center text-meta text-text-2">No hay fotos ni PDF de soportes en este mes.</p>
      )}
      <Button
        type="button"
        variant="outline"
        onClick={() => {
          showActionToast("Elige Guardar como PDF en la pantalla de impresión.");
          setTimeout(() => window.print(), 300);
        }}
      >
        <Printer aria-hidden /> Imprimir o guardar PDF
      </Button>
    </div>
  );

  const pendientes =
    sinSoporte.length + porRevisar.length + porAprobar.length > 0 ? (
      <section aria-label="Pendientes del mes" className="border-2 border-status-available-border bg-status-available-bg p-3">
        <h2 className="text-meta font-semibold text-ink">Pendientes de {mesNombre}</h2>
        <ul className="mt-1 flex flex-col gap-1 text-body text-ink">
          {sinSoporte.length ? (
            <li>
              <Link href="/pagos?tab=gastos&cat=sin-soporte" className="underline underline-offset-4 print:no-underline">
                {sinSoporte.length} gasto{sinSoporte.length === 1 ? "" : "s"} sin foto de soporte ({formatMoney(sumAmounts(sinSoporte))})
              </Link>
            </li>
          ) : null}
          {porRevisar.length ? (
            <li>
              {porRevisar.length} pago{porRevisar.length === 1 ? "" : "s"} de la secretaria por revisar
            </li>
          ) : null}
          {porAprobar.length ? (
            <li>
              {porAprobar.length} pago{porAprobar.length === 1 ? "" : "s"} por aprobar que vencen en {mesNombre}
            </li>
          ) : null}
        </ul>
      </section>
    ) : null;

  const balance = (
    <Blueprint tone="dark" className="bg-ink p-4 text-paper print:border-2 print:border-ink print:bg-paper print:text-ink">
      <p className="text-body font-semibold text-accent-500 print:text-ink">{balanceLabel}</p>
      <div className="tabular mt-1 font-heading text-hero font-bold">
        {m.balance > 0 ? "+ " : m.balance < 0 ? "− " : ""}
        <Money value={Math.abs(m.balance)} className="text-paper print:text-ink" />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 border-t border-ink-line pt-3">
        <div>
          <p className="text-label font-semibold text-accent-500 print:text-ink">Entró</p>
          <p className="tabular font-heading text-figure font-bold">
            <Money value={m.entro} className="text-paper print:text-ink" />
          </p>
          <p className="text-meta text-text-on-dark print:text-ink">{m.pagosRecibidos} cobros</p>
        </div>
        <div>
          <p className="text-label font-semibold text-accent-500 print:text-ink">Salió</p>
          <p className="tabular font-heading text-figure font-bold">
            <Money value={m.salio} className="text-paper print:text-ink" />
          </p>
          <p className="text-meta text-text-on-dark print:text-ink">{m.gastos} gastos y sueldos</p>
        </div>
      </div>
      <p className="mt-3 text-meta text-text-on-dark print:text-ink">Base caja: cuenta solo la plata que entró o salió en {mesNombre}.</p>
    </Blueprint>
  );

  const facturacion = (
    <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {[
        { t: `Facturado en ${mesNombre}`, v: m.facturado, s: `${facturasMes.length} factura${facturasMes.length === 1 ? "" : "s"} emitida${facturasMes.length === 1 ? "" : "s"}` },
        { t: `Cobrado en ${mesNombre}`, v: m.entro, s: `${pagosMes.length} abono${pagosMes.length === 1 ? "" : "s"}` },
        { t: "Cartera pendiente hoy", v: cartera, s: `${conSaldo} factura${conSaldo === 1 ? "" : "s"} con saldo` },
      ].map((b) => (
        <div key={b.t} className="border border-divider p-3 break-inside-avoid">
          <p className="text-label font-semibold text-text-2">{b.t}</p>
          <p className="tabular font-heading text-figure font-bold text-ink">
            <Money value={b.v} />
          </p>
          <p className="text-meta text-text-2">{b.s}</p>
        </div>
      ))}
    </section>
  );

  const salidas =
    porCategoria.length === 0 ? null : (
      <section className="break-inside-avoid">
        <h2 className="text-meta font-semibold text-text-2">Salidas por categoría</h2>
        <ul className="mt-2 border border-divider">
          {porCategoria.map((c) => (
            <li key={c.cat} className="flex min-h-14 items-center gap-3 border-b border-divider px-3 py-2 last:border-b-0">
              <CategoryIcon kind={c.cat} className="print:hidden" />
              <span className="min-w-0 flex-1">
                <span className="block text-body font-semibold text-ink">{EXPENSE_CAT_META[c.cat].label}</span>
                <span className="block text-meta text-text-2">
                  {c.count} registro{c.count === 1 ? "" : "s"} · {m.salio > 0 ? Math.round((c.amount / m.salio) * 100) : 0}%
                </span>
              </span>
              <span className="tabular text-body font-semibold text-ink">{formatMoney(c.amount)}</span>
            </li>
          ))}
          <li className="flex min-h-12 items-center justify-between border-t-2 border-ink px-3 font-bold text-ink">
            <span className="text-body">Total salidas</span>
            <span className="tabular text-body">{formatMoney(m.salio)}</span>
          </li>
        </ul>
      </section>
    );

  const nomina =
    payroll.length === 0 ? null : (
      <section className="break-inside-avoid">
        <h2 className="text-meta font-semibold text-text-2">Nómina de {mesNombre}</h2>
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
          {[
            { t: "1ra quincena", q: q1 },
            { t: "2da quincena", q: q2 },
          ].map(({ t, q }) => (
            <div key={t} className="border border-divider p-3">
              <p className="text-label font-semibold text-text-2">{t}</p>
              <p className="tabular text-body font-bold text-ink">{formatMoney(pagadoQ(q))}</p>
              <p className="text-meta text-text-2">
                Pagados {q.filter((p) => p.paid).length} de {q.length}
              </p>
            </div>
          ))}
          <div className="border border-ink p-3">
            <p className="text-label font-semibold text-text-2">Total nómina</p>
            <p className="tabular text-body font-bold text-ink">{formatMoney(pagadoQ(q1) + pagadoQ(q2))}</p>
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          className="mt-2 print:hidden"
          aria-expanded={nominaAbierta}
          onClick={() => setNominaAbierta((v) => !v)}
        >
          <ChevronDown aria-hidden className={cn("transition-transform", nominaAbierta && "rotate-180")} />
          Ver detalle por operario
        </Button>
        <table className={cn("mt-2 w-full border border-divider text-left text-meta", !nominaAbierta && "hidden print:table")}>
          <thead>
            <tr className="border-b border-divider">
              <th className="p-2 font-semibold">Operario</th>
              <th className="p-2 text-right font-semibold">1ra</th>
              <th className="p-2 text-right font-semibold">2da</th>
              <th className="p-2 text-right font-semibold">Total</th>
            </tr>
          </thead>
          <tbody>
            {payroll.map((p) => {
              const a = q1.find((x) => x.id === p.id)?.paid ? p.amount : 0;
              const b = q2.find((x) => x.id === p.id)?.paid ? p.amount : 0;
              return (
                <tr key={p.id} className="border-b border-divider last:border-b-0">
                  <td className="p-2">{p.name}</td>
                  <td className="tabular p-2 text-right">{a ? formatMoney(a) : "—"}</td>
                  <td className="tabular p-2 text-right">{b ? formatMoney(b) : "—"}</td>
                  <td className="tabular p-2 text-right font-semibold">{formatMoney(a + b)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    );

  const visibles = verTodos ? movimientos : movimientos.slice(0, 20);
  const movs =
    totalMov === 0 ? null : (
      <section>
        <h2 className="text-meta font-semibold text-text-2">Movimientos de {mesNombre}</h2>
        <div className="mt-2 print:hidden">
          <Segmented
            label="Filtrar movimientos"
            value={filtro}
            onChange={(v) => setFiltro(v as Filtro)}
            options={[
              { value: "todos", label: "Todos", count: totalMov },
              { value: "entradas", label: "Entradas", count: pagosMes.length },
              { value: "salidas", label: "Salidas", count: gastosMes.length },
            ]}
          />
        </div>
        <ul className="mt-2 flex flex-col gap-2">
          {movimientos.map((x, i) => (
            <li
              key={x.key}
              className={cn("flex flex-col gap-1 border border-divider p-3 break-inside-avoid", !visibles.includes(x) && "hidden print:flex", i >= 20 && !verTodos && "hidden print:flex")}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2 text-body font-semibold text-ink">
                    {formatShortDate(x.date)} ·{" "}
                    <StatusBadge tone={x.kind === "entrada" ? "working" : "off"}>{x.kind === "entrada" ? "Entrada" : "Salida"}</StatusBadge>
                    {x.who}
                  </span>
                  <span className="block text-meta text-text-2">{x.what}</span>
                </span>
                <span className={cn("tabular shrink-0 text-body font-semibold", x.kind === "entrada" ? "text-status-working-text" : "text-ink")}>
                  {x.kind === "entrada" ? "+" : "−"} {formatMoney(x.amount)}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 print:hidden">
                {x.photo ? (
                  <ViewSupportButton obligationId={x.obligationId} />
                ) : x.kind === "salida" ? (
                  <StatusBadge tone="maintenance">Sin soporte</StatusBadge>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
        {!verTodos && movimientos.length > 20 ? (
          <Button type="button" variant="outline" className="mt-2 w-full print:hidden" onClick={() => setVerTodos(true)}>
            Ver todos los {movimientos.length} movimientos
          </Button>
        ) : null}
      </section>
    );

  const cierre = (() => {
    if (estado === "curso") {
      return me.role === "owner" ? (
        <section id="cierre-de-mes" className="flex items-start gap-3 border border-divider bg-surface p-4 print:hidden">
          <Clock3 aria-hidden className="h-6 w-6 shrink-0" />
          <div>
            <h2 className="text-section font-semibold text-ink">Cierre de {mesNombre}</h2>
            <p className="text-body text-text-2">Podrás cerrar {mesNombre} a partir del 1 de {monthName(shiftMonth(mes, 1))}.</p>
          </div>
        </section>
      ) : null;
    }
    if (cerrado && closure) {
      return (
        <section id="cierre-de-mes" className="flex flex-col gap-2 border border-status-working bg-status-working-bg p-4">
          <h2 className="flex items-center gap-2 text-section font-semibold text-ink">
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
      <section id="cierre-de-mes" className="flex flex-col gap-3 border-2 border-ink p-4 print:hidden">
        <h2 className="text-section font-semibold text-ink">Cerrar {label}</h2>
        <p className="text-body text-ink">
          Entró {formatMoney(m.entro)} · Salió {formatMoney(m.salio)} · {totalMov} movimientos
        </p>
        {closure?.reopenedAt ? (
          <p className="text-meta text-text-2">
            Reabierto por {closure.reopenedBy} el {fecha(closure.reopenedAt)}: {closure.reopenReason}
          </p>
        ) : null}
        {sinSoporte.length ? (
          <p className="flex items-start gap-2 text-body text-ink">
            <AlertTriangle aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-status-maintenance-text" />
            <span>
              {sinSoporte.length} gasto{sinSoporte.length === 1 ? "" : "s"} sin foto de soporte ({formatMoney(sumAmounts(sinSoporte))}).{" "}
              <Link href="/pagos?tab=gastos&cat=sin-soporte" className="font-semibold underline underline-offset-4">
                Ver gastos sin soporte
              </Link>
            </span>
          </p>
        ) : null}
        {bloqueado ? (
          <div className="flex flex-col gap-2 border-2 border-status-available-border bg-status-available-bg p-3">
            <p className="flex items-start gap-2 text-body text-ink">
              <ClipboardCheck aria-hidden className="mt-0.5 h-5 w-5 shrink-0" />
              {porRevisar.length} pago{porRevisar.length === 1 ? "" : "s"} de la secretaria sin revisar. Revísalos antes de cerrar.
            </p>
            <Button type="button" onClick={() => open({ kind: "aprobaciones" })}>
              Revisar los {porRevisar.length} pago{porRevisar.length === 1 ? "" : "s"}
            </Button>
          </div>
        ) : sinSoporte.length === 0 ? (
          <p className="flex items-center gap-2 text-body text-status-working-text">
            <Check aria-hidden className="h-5 w-5" /> Todo listo: todos los gastos tienen soporte y no hay pagos por revisar.
          </p>
        ) : null}
        <p className="text-meta text-text-2">Al cerrar el mes, nadie podrá agregar ni cambiar movimientos con fecha de {mesNombre}.</p>
        {confirmando ? (
          <div className="flex flex-col gap-2 border border-ink p-3">
            <p className="text-body font-semibold text-ink">¿Cerrar {label}?</p>
            <p className="text-body text-ink">Nadie podrá anotar ni anular pagos en {mesNombre} hasta que un socio lo reabra.</p>
            <div className="flex flex-col-reverse gap-2 sm:grid sm:grid-cols-2">
              <Button type="button" variant="outline" onClick={() => setConfirmando(false)}>
                Cancelar
              </Button>
              <Button type="button" onClick={() => void actions.closeMonth(mes, label, () => setConfirmando(false))}>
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

  const contenido = (
    <div className="flex flex-col gap-5">
      <div className="hidden print:block">
        <p className="font-heading text-figure font-bold">EXCAVAL · Resumen mensual de {label}</p>
        <p className="text-meta">
          {cerrado && closure ? `Mes cerrado por ${closure.closedBy} el ${fecha(closure.closedAt)}` : "Borrador: mes abierto"} · Generado el{" "}
          {formatLongDate(hoy)} por {me.name}
        </p>
      </div>
      {selector}
      {estado === "abierto" && me.role === "owner" ? (
        <a href="#cierre-de-mes" className="text-meta font-semibold underline underline-offset-4 print:hidden">
          Este mes ya terminó y sigue abierto.
        </a>
      ) : null}
      {vacio ? (
        <EmptyState title={`No hay movimientos en ${label}`} text="Todavía no se anotaron cobros ni gastos en este mes." />
      ) : (
        <>
          {descargas}
          {pendientes}
          {balance}
          {facturacion}
          {salidas}
          {nomina}
          {movs}
        </>
      )}
      {cierre}
    </div>
  );

  return (
    <>
      <div className="lg:hidden print:block">
        <div className="print:hidden">
          <MobileHeader title="Resumen del mes" meta={Mes} />
        </div>
        <main className="flex flex-col gap-4 px-4 pt-4 pb-[110px] print:p-0">{contenido}</main>
      </div>
      <div className="hidden lg:flex lg:flex-1 lg:flex-col print:hidden">
        <DesktopTopbar title="Resumen del mes" />
        <main className="flex-1 overflow-y-auto px-6 py-5 pb-8">
          <div className="mx-auto max-w-[900px]">{contenido}</div>
        </main>
      </div>
    </>
  );
}
