"use client";

import type { ComponentProps } from "react";
import { FormBody, FormHeader } from "@/components/features/forms/form-kit";
import { ActionTile, ActionTiles } from "@/components/shared/action-tile";
import type { Panel } from "./panel-context";

type Option = Omit<ComponentProps<typeof ActionTile>, "onClick"> & { panel?: Panel };

const OPTIONS: Option[] = [
  { title: "Gasto", sub: "Algo que ya pagaste", icon: "pagos", panel: { kind: "gasto" }, wide: true },
  { title: "Me pagaron", sub: "Abono o pago completo", icon: "cobros", panel: { kind: "me-pagaron" } },
  { title: "Algo por pagar", sub: "Proveedor, cuota o SOAT", icon: "porpagar", panel: { kind: "por-pagar" } },
  { title: "Nueva factura", sub: "Un cobro nuevo", icon: "factura", panel: { kind: "factura" } },
  { title: "Cotizar un trabajo", sub: "No genera cobro", icon: "cotizar", href: "/presupuesto" },
];

/** Hoja "＋ Anotar" (D-009): las 5 cosas que se anotan, lo más frecuente arriba. */
export function AnotarMenu({ onPick }: { onPick: (panel: Panel) => void }) {
  return (
    <>
      <FormHeader title="¿Qué quieres anotar?" />
      <FormBody ground compact>
        <ActionTiles label="Qué anotar">
          {OPTIONS.map(({ panel, ...option }) => (
            <ActionTile key={option.title} {...option} onClick={panel ? () => onPick(panel) : undefined} />
          ))}
        </ActionTiles>
      </FormBody>
    </>
  );
}
