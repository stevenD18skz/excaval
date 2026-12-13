import {
  ArrowDownLeft,
  Building2,
  CircleParking,
  Fuel,
  HardHat,
  Landmark,
  Package,
  Plug,
  Receipt,
  ShieldCheck,
  Wallet,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { ExpenseCat } from "@/lib/excaval/types";

/** Icono de cada categoría de gasto: reemplaza los códigos REP, CMB, SUE… (D-012). */
const CAT_ICON: Record<ExpenseCat, LucideIcon> = {
  REPUESTO: Package,
  REPARACION: Wrench,
  COMBUSTIBLE: Fuel,
  OTRO: Receipt,
  SUELDO: HardHat,
  PARQUEADERO: CircleParking,
  CUOTA_CREDITO: Wallet,
  SEGURO_SOAT: ShieldCheck,
  ARRIENDO: Building2,
  SERVICIOS: Plug,
  IMPUESTO: Landmark,
};

interface CategoryIconProps {
  /** Categoría del gasto, o "income" para plata que entró. */
  kind: ExpenseCat | "income";
  size?: "md" | "lg";
  className?: string;
}

/** Cuadro con icono: verde con flecha entrando si entró plata; negro con el icono de la categoría si salió. */
export function CategoryIcon({ kind, size = "md", className }: CategoryIconProps) {
  const Icon = kind === "income" ? ArrowDownLeft : CAT_ICON[kind];
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center border",
        size === "lg" ? "h-12 w-12" : "h-11 w-11",
        kind === "income"
          ? "border-status-working bg-status-working-bg text-status-working-text"
          : "border-ink bg-surface text-ink",
        className
      )}
    >
      <Icon className={size === "lg" ? "h-6 w-6" : "h-5 w-5"} strokeWidth={1.8} />
    </span>
  );
}
