import type { IconName } from "@/components/icons/excaval-icon";

interface NavItem {
  href: string;
  label: string;
  icon: IconName;
  /** Otras pantallas que viven dentro de esta en el celular. */
  also?: readonly string[];
  writeOnly?: boolean;
}

/** Navegación principal (D-009). El "＋ Anotar" va en medio de Cobros y Pagos. */
export const NAV_MAIN: readonly NavItem[] = [
  { href: "/dashboard", label: "Inicio", icon: "inicio" },
  // En el celular, Clientes vive dentro de Cobros y Cotizar dentro de Máquinas.
  { href: "/cobros", label: "Cobros", icon: "cobros", also: ["/clientes"] },
  { href: "/pagos", label: "Pagos", icon: "pagos" },
  { href: "/maquinas", label: "Máquinas", icon: "maquinas", also: ["/presupuesto"] },
];

/** Solo en la barra lateral de escritorio. Cotizar no lo ve el contador. */
export const NAV_SECONDARY: readonly NavItem[] = [
  { href: "/resumen", label: "Resultados", icon: "resultados" },
  { href: "/clientes", label: "Clientes", icon: "clientes" },
  { href: "/presupuesto", label: "Cotizar", icon: "cotizar", writeOnly: true },
];

/** Quinta pestaña del contador (no tiene "＋ Anotar"): su pantalla principal (objeción 4 de agy). */
export const NAV_RESUMEN: NavItem = { href: "/resumen", label: "Resultados", icon: "resultados" };

export function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
