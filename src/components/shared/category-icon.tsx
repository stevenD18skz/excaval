import { ExcavalIcon, type IconName } from "@/components/icons/excaval-icon";
import { cn } from "@/lib/utils";
import type { ExpenseCat } from "@/lib/excaval/types";

/** Icono propio de cada categoría de gasto (D-053): reemplaza los códigos REP, CMB, SUE… (D-012). */
const CAT_ICON: Record<ExpenseCat, IconName> = {
  REPUESTO: "repuestos",
  REPARACION: "taller",
  COMBUSTIBLE: "acpm",
  OTRO: "otro",
  SUELDO: "sueldos",
  PARQUEADERO: "parqueadero",
  CUOTA_CREDITO: "cuota",
  SEGURO_SOAT: "soat",
  ARRIENDO: "arriendo",
  SERVICIOS: "servicios",
  IMPUESTO: "impuesto",
};

interface CategoryIconProps {
  /** Categoría del gasto, o "income" para plata que entró. */
  kind: ExpenseCat | "income";
  size?: "md" | "lg";
  className?: string;
}

/** Lo que salió: su categoría en negro, blanco y amarillo. Lo que entró: el recibo con la flecha, sobre verde. */
export function CategoryIcon({ kind, size = "md", className }: CategoryIconProps) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-md",
        size === "lg" ? "h-14 w-14" : "h-11 w-11",
        kind === "income" ? "bg-status-working-bg text-status-working-text [--icon-2:var(--status-working)]" : "bg-ink text-paper",
        className
      )}
    >
      <ExcavalIcon name={kind === "income" ? "cobros" : CAT_ICON[kind]} className={size === "lg" ? "h-8 w-8" : "h-6 w-6"} />
    </span>
  );
}
