"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { Search, SearchX, X } from "lucide-react";
import { Plate } from "@/components/shared/plate";
import { StatusBadge, invoiceStatusLabel, invoiceStatusTone, machineStatusLabel } from "@/components/shared/status-badge";
import { useExcavalData } from "@/lib/excaval/data-context";
import { useInvoiceViews } from "@/lib/excaval/use-views";
import { dueLabel, today } from "@/lib/excaval/dates";
import { formatMoney } from "@/lib/excaval/money";
import { EXPENSE_CAT_META } from "@/lib/excaval/types";

/** Sin tildes ni mayúsculas: "construccion" encuentra "Construcción". */
function norm(text: string): string {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

const RECENT_KEY = "excaval-busquedas";
function readRecent(): string[] {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]").slice(0, 3);
  } catch {
    return [];
  }
}
const recentListeners = new Set<() => void>();
let recentCache: string[] | null = null;
function useRecent(): string[] {
  return useSyncExternalStore(
    (l) => {
      recentListeners.add(l);
      return () => recentListeners.delete(l);
    },
    () => (recentCache ??= readRecent()),
    () => []
  );
}
function saveRecent(term: string) {
  const list = [term, ...readRecent().filter((t) => t !== term)].slice(0, 3);
  localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  recentCache = list;
  recentListeners.forEach((l) => l());
}
function clearRecent() {
  localStorage.removeItem(RECENT_KEY);
  recentCache = [];
  recentListeners.forEach((l) => l());
}

const PER_GROUP = 4;

interface Row {
  key: string;
  href: string;
  title: React.ReactNode;
  sub: string;
  trailing?: React.ReactNode;
}

/** Buscador global (agy Fase 4 §5): facturas, clientes, máquinas, por pagar y proveedores. */
export function BuscarPanel({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState("");
  const recent = useRecent();
  const invoices = useInvoiceViews();
  const clients = useExcavalData((d) => d.clients);
  const machines = useExcavalData((d) => d.machines);
  const payables = useExcavalData((d) => d.payables);
  const suppliers = useExcavalData((d) => d.suppliers);
  const hoy = today();

  const groups = useMemo(() => {
    const q = norm(query.trim());
    if (!q) return [];
    const qDigits = q.replace(/\D/g, "");
    const clientName = new Map(clients.map((c) => [c.id, c.name]));
    const has = (...fields: (string | undefined | null)[]) => fields.some((f) => f && norm(f).includes(q));

    const facturas: Row[] = invoices
      .filter(
        (i) =>
          has(i.reference, i.concept, clientName.get(i.clientId)) ||
          (qDigits.length >= 2 && i.reference.replace(/\D/g, "").includes(qDigits))
      )
      .map((i) => ({
        key: `f-${i.id}`,
        href: `/cobros?factura=${i.id}`,
        title: (
          <span className="flex flex-wrap items-center gap-2">
            {clientName.get(i.clientId) ?? "Cliente"}
            <StatusBadge tone={invoiceStatusTone(i)}>{invoiceStatusLabel(i)}</StatusBadge>
          </span>
        ),
        sub: `Factura ${i.reference} · ${i.concept}`,
        trailing: formatMoney(i.status === "PAID" ? i.amount : i.remaining),
      }));

    const saldo = new Map<string, number>();
    for (const i of invoices) saldo.set(i.clientId, (saldo.get(i.clientId) ?? 0) + i.remaining);
    const clientes: Row[] = clients
      .filter((c) => has(c.name, c.contact) || (qDigits.length >= 3 && c.phone.replace(/\D/g, "").includes(qDigits)))
      .map((c) => ({
        key: `c-${c.id}`,
        href: `/clientes?cliente=${c.id}`,
        title: c.name,
        sub: [c.contact, c.phone].filter(Boolean).join(" · ") || "Sin contacto",
        trailing: (saldo.get(c.id) ?? 0) > 0 ? `Debe ${formatMoney(saldo.get(c.id)!)}` : "Al día",
      }));

    const maquinas: Row[] = machines
      .filter((m) => has(m.code, m.name, m.type, m.location, m.client))
      .map((m) => ({
        key: `m-${m.code}`,
        href: `/maquinas?maquina=${m.code}`,
        title: (
          <span className="flex flex-wrap items-center gap-2">
            <Plate>{m.code}</Plate> {m.name}
          </span>
        ),
        sub: `${machineStatusLabel(m.status)} · ${m.location}`,
      }));

    const porPagar: Row[] = payables
      .filter((p) => has(p.partyName, p.concept, p.reference, p.machineCode === "—" ? null : p.machineCode))
      .map((p) => ({
        key: `p-${p.id}`,
        href: `/pagos?tab=por-pagar&pago=${p.id}`,
        title: (
          <span className="flex flex-wrap items-center gap-2">
            {p.partyName || p.concept}
            <StatusBadge tone={p.awaitingApproval ? "available" : p.dueOn < hoy ? "maintenance" : "off"}>
              {p.awaitingApproval ? "Por aprobar" : p.dueOn < hoy ? "Vencido" : "Por pagar"}
            </StatusBadge>
          </span>
        ),
        sub: `${EXPENSE_CAT_META[p.cat].label} · ${dueLabel(p.dueOn, hoy)}`,
        trailing: formatMoney(p.remaining),
      }));

    const proveedores: Row[] = suppliers
      .filter((s) => has(s.name) || (qDigits.length >= 3 && s.phone.replace(/\D/g, "").includes(qDigits)))
      .map((s) => {
        const pend = payables.filter((p) => p.partyId === s.id).length;
        return {
          key: `s-${s.id}`,
          href: `/pagos?tab=por-pagar&proveedor=${s.id}`,
          title: s.name,
          sub: [s.phone, pend ? `${pend} pago${pend === 1 ? "" : "s"} pendiente${pend === 1 ? "" : "s"}` : "Sin pagos pendientes"]
            .filter(Boolean)
            .join(" · "),
        };
      });

    return [
      { label: "Facturas", all: "/cobros", rows: facturas },
      { label: "Clientes", all: "/cobros?tab=clientes", rows: clientes },
      { label: "Máquinas", all: "/maquinas", rows: maquinas },
      { label: "Cuentas por pagar", all: "/pagos", rows: porPagar },
      { label: "Proveedores", all: "/pagos", rows: proveedores },
    ].filter((g) => g.rows.length > 0);
  }, [query, invoices, clients, machines, payables, suppliers, hoy]);

  function go() {
    if (query.trim()) saveRecent(query.trim());
    onClose();
  }

  return (
    <div className="flex min-h-[60dvh] flex-col">
      <div className="sticky top-0 z-10 border-b border-divider bg-paper py-3 pr-16 pl-4">
        <label htmlFor="buscar-global" className="sr-only">
          Buscar
        </label>
        <div className="flex min-h-14 items-center gap-2 border border-border-control px-3.5 focus-ring-within">
          <Search aria-hidden className="h-5 w-5 text-text-2" />
          <input
            id="buscar-global"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cliente, placa, factura o proveedor"
            className="w-full bg-transparent text-field text-ink outline-none"
          />
          {query ? (
            <button
              type="button"
              aria-label="Limpiar búsqueda"
              onClick={() => setQuery("")}
              className="flex h-12 w-12 shrink-0 items-center justify-center"
            >
              <X aria-hidden className="h-5 w-5" />
            </button>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col gap-5 p-4">
        {!query.trim() ? (
          <>
            <p className="text-body text-text-2">Escribe un nombre, placa o número de factura.</p>
            {recent.length > 0 ? (
              <section>
                <div className="flex items-center justify-between">
                  <h3 className="text-meta font-semibold text-text-2">Búsquedas recientes</h3>
                  <button type="button" onClick={clearRecent} className="min-h-12 px-2 text-meta font-semibold underline underline-offset-4">
                    Borrar
                  </button>
                </div>
                <ul className="flex flex-wrap gap-2">
                  {recent.map((t) => (
                    <li key={t}>
                      <button
                        type="button"
                        onClick={() => setQuery(t)}
                        className="min-h-12 border border-border-control px-3 text-meta font-semibold text-ink hover:bg-surface"
                      >
                        {t}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            <section>
              <h3 className="text-meta font-semibold text-text-2">Atajos</h3>
              <ul className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {[
                  { label: "Facturas vencidas", href: "/cobros?f=vencidas" },
                  { label: "Pagos esta semana", href: "/pagos?f=semana" },
                  { label: "Máquinas en taller", href: "/maquinas?mfilter=MAINTENANCE" },
                  { label: "Resumen del mes", href: "/resumen" },
                ].map((a) => (
                  <li key={a.href}>
                    <Link
                      href={a.href}
                      onClick={onClose}
                      className="flex min-h-12 items-center border border-border-control px-3 text-body font-semibold text-ink hover:bg-surface"
                    >
                      {a.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </>
        ) : groups.length === 0 ? (
          <div className="flex flex-col items-start gap-2">
            <SearchX aria-hidden className="h-8 w-8 text-text-2" />
            <p className="text-section font-semibold text-ink">No encontramos &quot;{query.trim()}&quot;</p>
            <p className="text-body text-text-2">
              Prueba con el nombre del cliente, la placa (ej. EX-01) o el número de factura.
            </p>
            <button
              type="button"
              onClick={() => setQuery("")}
              className="min-h-12 border border-border-control px-4 text-body font-semibold text-ink hover:bg-surface"
            >
              Limpiar búsqueda
            </button>
          </div>
        ) : (
          groups.map((g) => (
            <section key={g.label} aria-label={g.label}>
              <h3 className="text-meta font-semibold text-text-2">
                {g.label} · {g.rows.length}
              </h3>
              <ul className="mt-2 flex flex-col gap-2">
                {g.rows.slice(0, PER_GROUP).map((r) => (
                  <li key={r.key}>
                    <Link
                      href={r.href}
                      onClick={go}
                      className="flex min-h-16 items-center gap-3 border border-divider p-3 hover:bg-surface"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block text-body font-semibold text-ink">{r.title}</span>
                        <span className="block text-meta text-text-2">{r.sub}</span>
                      </span>
                      {r.trailing ? (
                        <span className="tabular shrink-0 text-right text-meta font-semibold text-ink">{r.trailing}</span>
                      ) : null}
                    </Link>
                  </li>
                ))}
              </ul>
              {g.rows.length > PER_GROUP ? (
                <Link
                  href={g.all}
                  onClick={go}
                  className="mt-2 flex min-h-12 items-center text-meta font-semibold text-ink underline underline-offset-4"
                >
                  Ver todos en {g.label} ({g.rows.length})
                </Link>
              ) : null}
            </section>
          ))
        )}
      </div>
    </div>
  );
}
