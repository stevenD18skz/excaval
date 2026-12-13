"use client";

import Link from "next/link";
import { ArrowDownLeft, Calculator, CalendarClock, FilePlus2, Receipt, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { FormHeader } from "@/components/features/forms/form-kit";
import type { Panel } from "./panel-context";

interface Option {
  title: string;
  sub: string;
  icon: LucideIcon;
  box: string;
  panel?: Panel;
  href?: string;
}

const OPTIONS: Option[] = [
  { title: "Anotar gasto", sub: "Algo que ya pagaste", icon: Receipt, box: "bg-surface border-ink", panel: { kind: "gasto" } },
  {
    title: "Algo por pagar",
    sub: "Proveedor, cuota, SOAT o pago que se repite",
    icon: CalendarClock,
    box: "bg-surface border-ink",
    panel: { kind: "por-pagar" },
  },
  {
    title: "Me pagaron",
    sub: "Abono o pago completo de un cliente",
    icon: ArrowDownLeft,
    box: "bg-status-working-bg border-status-working text-status-working-text",
    panel: { kind: "me-pagaron" },
  },
  {
    title: "Nueva factura",
    sub: "Cobro nuevo a un cliente",
    icon: FilePlus2,
    box: "bg-accent-100 border-status-available-border",
    panel: { kind: "factura" },
  },
  {
    title: "Cotizar un trabajo",
    sub: "Calcular horas y tarifa (no genera cobro)",
    icon: Calculator,
    box: "bg-surface border-border-control",
    href: "/presupuesto",
  },
];

/** Hoja "＋ Anotar" (D-009): las 5 cosas que se anotan, en una lista grande. */
export function AnotarMenu({ onPick, onClose }: { onPick: (panel: Panel) => void; onClose: () => void }) {
  return (
    <>
      <FormHeader title="¿Qué quieres anotar?" />
      <ul className="flex flex-col p-4">
        {OPTIONS.map((opt, i) => {
          const Icon = opt.icon;
          const inner = (
            <>
              <span aria-hidden className={cn("flex h-11 w-11 shrink-0 items-center justify-center border", opt.box)}>
                <Icon className="h-6 w-6" strokeWidth={1.8} />
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="text-section font-semibold text-ink">{opt.title}</span>
                <span className="text-meta text-text-2">{opt.sub}</span>
              </span>
            </>
          );
          const cls = cn(
            "flex min-h-16 w-full items-center gap-3 border border-border-control px-3 py-2.5 text-left hover:bg-surface",
            i === OPTIONS.length - 1 ? "mt-3" : "mt-2 first:mt-0"
          );
          return (
            <li key={opt.title}>
              {opt.href ? (
                <Link href={opt.href} className={cls} onClick={onClose}>
                  {inner}
                </Link>
              ) : (
                <button type="button" className={cls} onClick={() => opt.panel && onPick(opt.panel)}>
                  {inner}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
