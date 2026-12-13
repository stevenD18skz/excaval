"use client";

import { useMemo } from "react";
import { useExcavalData } from "./data-context";

const useContextData = () => useExcavalData((d) => d);
import { buildInvoiceViews } from "./aggregates";
import { buildAvisos, type Aviso } from "./avisos";
import { today } from "./dates";
import type { InvoiceView } from "./types";

/** Facturas con estado, saldo y mora calculados. */
export function useInvoiceViews(): InvoiceView[] {
  const invoices = useExcavalData((d) => d.invoices);
  const payments = useExcavalData((d) => d.payments);
  const hoy = today();
  return useMemo(() => buildInvoiceViews(invoices, payments, hoy), [invoices, payments, hoy]);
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
