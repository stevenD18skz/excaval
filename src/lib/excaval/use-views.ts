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
