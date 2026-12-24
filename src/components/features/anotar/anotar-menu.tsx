"use client";

import { ArrowDownLeft, Calculator, CalendarClock, FilePlus2, Receipt, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { FormHeader } from "@/components/features/forms/form-kit";
import { ListGroup, ListRow } from "@/components/shared/list";
import type { Panel } from "./panel-context";

const OPTIONS: { title: string; sub: string; icon: LucideIcon; box?: string; panel?: Panel; href?: string }[] = [
  { title: "Gasto", sub: "Algo que ya pagaste", icon: Receipt, panel: { kind: "gasto" } },
  {
    title: "Me pagaron",
    sub: "Abono o pago completo de un cliente",
    icon: ArrowDownLeft,
    box: "bg-status-working-bg text-status-working-text",
    panel: { kind: "me-pagaron" },
  },
  { title: "Algo por pagar", sub: "Proveedor, cuota, SOAT o pago que se repite", icon: CalendarClock, panel: { kind: "por-pagar" } },
  { title: "Nueva factura", sub: "Un cobro nuevo a un cliente", icon: FilePlus2, panel: { kind: "factura" } },
  { title: "Cotizar un trabajo", sub: "Calcula horas y tarifa, no genera cobro", icon: Calculator, href: "/presupuesto" },
];

/** Hoja "＋ Anotar" (D-009): las 5 cosas que se anotan, lo más frecuente arriba. */
export function AnotarMenu({ onPick }: { onPick: (panel: Panel) => void }) {
  return (
    <>
      <FormHeader title="¿Qué quieres anotar?" />
      <ListGroup className="pb-[max(1rem,env(safe-area-inset-bottom))]">
        {OPTIONS.map(({ title, sub, icon: Icon, box, panel, href }) => (
          <ListRow
            key={title}
            href={href}
            onClick={panel ? () => onPick(panel) : undefined}
            leading={
              <span aria-hidden className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-md", box ?? "bg-surface text-ink")}>
                <Icon className="h-6 w-6" strokeWidth={2} />
              </span>
            }
            title={title}
            sub={sub}
            className="min-h-18 items-center"
          />
        ))}
      </ListGroup>
    </>
  );
}
