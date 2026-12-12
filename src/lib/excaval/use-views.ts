"use client";

import { useMemo } from "react";
import { useExcavalStore } from "./store";
import { buildInvoiceViews } from "./aggregates";
import { today } from "./dates";
import type { InvoiceView } from "./types";

/**
 * Facturas con estado, saldo y mora calculados. Memorizado: un selector de
 * Zustand que devuelve un arreglo nuevo en cada render dispararía un ciclo.
 */
export function useInvoiceViews(): InvoiceView[] {
  const invoices = useExcavalStore((s) => s.invoices);
  const payments = useExcavalStore((s) => s.payments);
  const hoy = today();
  return useMemo(() => buildInvoiceViews(invoices, payments, hoy), [invoices, payments, hoy]);
}
