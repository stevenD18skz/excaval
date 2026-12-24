"use client";

import { Copy } from "lucide-react";
import { useMemo } from "react";
import { useExcavalData } from "@/lib/excaval/data-context";
import { findParecidos, parecidoTexto } from "@/lib/excaval/parecidos";
import type { Payable } from "@/lib/excaval/types";
import { usePanel } from "./panel-context";

/** "Puede estar repetido": avisa antes de aprobar o pagar, y abre el otro para compararlos. */
export function ParecidoNotice({ payable }: { payable: Payable }) {
  const payables = useExcavalData((d) => d.payables);
  const expenses = useExcavalData((d) => d.expenses);
  const { open } = usePanel();
  const otros = useMemo(() => findParecidos(payable, payables, expenses), [payable, payables, expenses]);
  if (otros.length === 0) return null;
  const otro = otros[0];
  return (
    <div className="relative z-10 flex flex-wrap items-center gap-x-3 rounded-md bg-status-available-bg py-1 pr-1 pl-3 text-status-available-text">
      <Copy aria-hidden className="h-5 w-5 shrink-0" />
      <p className="min-w-0 flex-1 basis-44 py-1.5 text-meta leading-snug">
        <strong className="block font-semibold">Puede estar repetido</strong>
        {parecidoTexto(otro)}
        {otros.length > 1 ? ` Y ${otros.length - 1} más.` : ""}
      </p>
      <button
        type="button"
        onClick={() => open(otro.kind === "pagado" ? { kind: "gasto-ver", expenseId: otro.id } : { kind: "cuenta", payableId: otro.id })}
        className="min-h-12 shrink-0 rounded-md px-3 text-meta font-semibold underline underline-offset-4 hover:bg-paper/60 active:bg-paper"
      >
        Ver el otro
      </button>
    </div>
  );
}
