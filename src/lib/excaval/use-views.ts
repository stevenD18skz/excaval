"use client";

import { useMemo } from "react";
import { useExcavalData } from "./data-context";

import { buildInvoiceViews } from "./aggregates";
import { buildAvisos, type Aviso } from "./avisos";
import { today } from "./dates";
import type { Client, InvoiceView } from "./types";

const useContextData = () => useExcavalData((d) => d);

/** Facturas con estado, saldo y mora calculados. */
export function useInvoiceViews(): InvoiceView[] {
  const invoices = useExcavalData((d) => d.invoices);
  const payments = useExcavalData((d) => d.payments);
  const hoy = today();
  return useMemo(() => buildInvoiceViews(invoices, payments, hoy), [invoices, payments, hoy]);
}

/** Cada cliente con lo que debe (cuenta los abonos): primero quien debe más. */
export function useClientBalances(): { client: Client; debe: number }[] {
  const clients = useExcavalData((d) => d.clients);
  const invoices = useInvoiceViews();
  return useMemo(() => {
    const saldo = new Map<string, number>();
    for (const i of invoices) saldo.set(i.clientId, (saldo.get(i.clientId) ?? 0) + i.remaining);
    return clients
      .map((client) => ({ client, debe: saldo.get(client.id) ?? 0 }))
      .sort((a, b) => b.debe - a.debe || a.client.name.localeCompare(b.client.name));
  }, [clients, invoices]);
}

/** Avisos de "Para atender" y la campana (mismo cálculo en los dos lugares). */
export function useAvisos(): Aviso[] {
  const data = useContextData();
  const invoices = useInvoiceViews();
  const hoy = today();
  return useMemo(() => buildAvisos(data, invoices, hoy), [data, invoices, hoy]);
}

/** ¿Esa fecha cae en un mes cerrado? (para avisar en el formulario antes de enviar). */
export function useMonthClosed(): (date: string) => boolean {
  const closures = useExcavalData((d) => d.closures);
  return useMemo(() => {
    const closed = new Set(closures.filter((c) => !c.reopenedAt).map((c) => c.month));
    return (date: string) => closed.has(date.slice(0, 7));
  }, [closures]);
}

export const MES_CERRADO = "Ese mes ya está cerrado. Elige otra fecha o pide a un socio que lo reabra.";
