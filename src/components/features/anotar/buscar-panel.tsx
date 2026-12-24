"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { FormBody, FormHeader } from "@/components/features/forms/form-kit";
import { EmptyState } from "@/components/shared/empty-state";
import { ActionTile, ActionTiles } from "@/components/shared/action-tile";
import { CategoryIcon } from "@/components/shared/category-icon";
import { InitialsTile } from "@/components/shared/item-card";
import { GroupHeader, ListGroup, ListRow } from "@/components/shared/list";
import { SearchField } from "@/components/shared/search-field";
import { Plate } from "@/components/shared/plate";
import { StatusBadge, invoiceStatusLabel, invoiceStatusTone, machineStatusLabel } from "@/components/shared/status-badge";
import { useExcavalData } from "@/lib/excaval/data-context";
import { useClientBalances, useInvoiceViews } from "@/lib/excaval/use-views";
import { addDays, dueLabel, today } from "@/lib/excaval/dates";
import { formatMoney } from "@/lib/excaval/money";
import { norm } from "@/lib/excaval/format";
import { EXPENSE_CAT_META } from "@/lib/excaval/types";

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
  leading?: React.ReactNode;
  sub: string;
  trailing?: React.ReactNode;
}

/** Buscador global (agy Fase 4 §5): facturas, clientes, máquinas, por pagar y proveedores. */
export function BuscarPanel() {
  const [query, setQuery] = useState("");
  const recent = useRecent();
  const invoices = useInvoiceViews();
  const balances = useClientBalances();
  const clients = useExcavalData((d) => d.clients);
  const machines = useExcavalData((d) => d.machines);
  const payables = useExcavalData((d) => d.payables);
  const suppliers = useExcavalData((d) => d.suppliers);
  const hoy = today();
  const vencidas = invoices.filter((i) => i.overdue).length;
  const semana = payables.filter((p) => !p.awaitingApproval && p.dueOn >= hoy && p.dueOn <= addDays(hoy, 7)).length;
  const enTaller = machines.filter((m) => m.status === "MAINTENANCE").length;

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
        leading: <InitialsTile name={clientName.get(i.clientId) ?? "Cliente"} />,
        title: (
          <span className="flex flex-wrap items-center gap-2">
            {clientName.get(i.clientId) ?? "Cliente"}
            <StatusBadge tone={invoiceStatusTone(i)}>{invoiceStatusLabel(i)}</StatusBadge>
          </span>
        ),
        sub: `Factura ${i.reference} · ${i.concept}`,
        trailing: formatMoney(i.status === "PAID" ? i.amount : i.remaining),
      }));

    const clientes: Row[] = balances
      .filter(({ client: c }) => has(c.name, c.contact) || (qDigits.length >= 3 && c.phone.replace(/\D/g, "").includes(qDigits)))
      .map(({ client: c, debe }) => ({
        key: `c-${c.id}`,
        href: `/clientes?cliente=${c.id}`,
        leading: <InitialsTile name={c.name} />,
        title: c.name,
        sub: [c.contact, c.phone].filter(Boolean).join(" · ") || "Sin contacto",
        trailing: debe > 0 ? `Debe ${formatMoney(debe)}` : "Al día",
      }));

    const maquinas: Row[] = machines
      .filter((m) => has(m.code, m.name, m.type, m.location, m.client))
      .map((m) => ({
        key: `m-${m.code}`,
        href: `/maquinas?maquina=${m.code}`,
        leading: <Plate size="lg">{m.code}</Plate>,
        title: m.name,
        sub: `${machineStatusLabel(m.status)} · ${m.location}`,
      }));

    const porPagar: Row[] = payables
      .filter((p) => has(p.partyName, p.concept, p.reference, p.machineCode === "—" ? null : p.machineCode))
      .map((p) => ({
        key: `p-${p.id}`,
        href: `/pagos?tab=por-pagar&pago=${p.id}`,
        leading: <CategoryIcon kind={p.cat} />,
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
          leading: <InitialsTile name={s.name} />,
          title: s.name,
          sub: [s.phone, pend ? `${pend} pago${pend === 1 ? "" : "s"} pendiente${pend === 1 ? "" : "s"}` : "Sin pagos pendientes"]
            .filter(Boolean)
            .join(" · "),
        };
      });

    return [
      { label: "Facturas", all: "/cobros", rows: facturas },
      { label: "Clientes", all: "/clientes", rows: clientes },
      { label: "Máquinas", all: "/maquinas", rows: maquinas },
      { label: "Cuentas por pagar", all: "/pagos", rows: porPagar },
      { label: "Proveedores", all: "/pagos", rows: proveedores },
    ].filter((g) => g.rows.length > 0);
  }, [query, balances, invoices, clients, machines, payables, suppliers, hoy]);

  const recordar = () => {
    if (query.trim()) saveRecent(query.trim());
  };

  // Los enlaces cierran la hoja solos (panel-context); aquí solo se recuerda lo buscado.
  return (
    <>
      <FormHeader title="Buscar" />
      <div className="bg-paper p-3">
        <SearchField label="Cliente, placa, factura o proveedor" value={query} onChange={setQuery} autoFocus />
      </div>
      <FormBody ground>
        {!query.trim() ? (
          <>
            {recent.length > 0 ? (
              <section>
                <div className="flex items-center justify-between px-1">
                  <h3 className="text-section font-semibold text-ink">Búsquedas recientes</h3>
                  <Button type="button" variant="ghost" onClick={clearRecent}>
                    Borrar
                  </Button>
                </div>
                <ul className="mt-1 flex flex-wrap gap-2">
                  {recent.map((t) => (
                    <li key={t}>
                      <Button type="button" variant="outline" onClick={() => setQuery(t)}>
                        {t}
                      </Button>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            <section>
              <GroupHeader title="Ir directo a" />
              <ActionTiles label="Ir directo a">
                <ActionTile icon="cobros" title="Facturas vencidas" href="/cobros?f=vencidas" badge={vencidas} />
                <ActionTile icon="porpagar" title="Pagos de esta semana" href="/pagos?f=semana" badge={semana} />
                <ActionTile icon="taller" title="Máquinas en taller" href="/maquinas?mfilter=MAINTENANCE" badge={enTaller} />
                <ActionTile icon="novedad" title="Máquinas con alertas" href="/maquinas?mfilter=alertas" />
                <ActionTile icon="clientes" title="Clientes" href="/clientes" />
                <ActionTile icon="resultados" title="Resultados del mes" href="/resumen" />
              </ActionTiles>
            </section>
          </>
        ) : groups.length === 0 ? (
          <EmptyState
            title={`No encontramos "${query.trim()}"`}
            text="Prueba con el nombre del cliente, la placa (EX-01) o el número de factura."
            action={{ label: "Borrar búsqueda", onClick: () => setQuery("") }}
          />
        ) : (
          <div className="flex flex-col gap-6" onClick={recordar}>
            {groups.map((g) => (
              <ListGroup key={g.label} title={g.label} meta={String(g.rows.length)}>
                {g.rows.slice(0, PER_GROUP).map((r) => (
                  <ListRow key={r.key} href={r.href} leading={r.leading} title={r.title} sub={r.sub} amount={r.trailing} />
                ))}
                {g.rows.length > PER_GROUP ? (
                  <ListRow href={g.all} title={`Ver todo en ${g.label.toLowerCase()}`} className="min-h-14 items-center" />
                ) : null}
              </ListGroup>
            ))}
          </div>
        )}
      </FormBody>
    </>
  );
}
