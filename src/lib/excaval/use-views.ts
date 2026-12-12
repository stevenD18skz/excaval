"use client";

import { useMemo } from "react";
import { useExcavalData } from "./data-context";
import { buildInvoiceViews } from "./aggregates";
import { today } from "./dates";
import type { InvoiceView } from "./types";

/** Facturas con estado, saldo y mora calculados. */
export function useInvoiceViews(): InvoiceView[] {
  const invoices = useExcavalData((d) => d.invoices);
  const payments = useExcavalData((d) => d.payments);
  const hoy = today();
  return useMemo(() => buildInvoiceViews(invoices, payments, hoy), [invoices, payments, hoy]);
}
