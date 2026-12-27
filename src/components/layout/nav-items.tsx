import type { IconName } from "@/components/icons/excaval-icon";

interface NavItem {
  href: string;
  label: string;
  icon: IconName;
  /** Otras pantallas que viven dentro de esta en el celular. */
  also?: readonly string[];
  writeOnly?: boolean;
}

/** Navegación principal (D-009). En el celular, "＋ Anotar" va entre Pagos y Máquinas. */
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

/** Última pestaña del celular: cómo va la empresa, a un toque desde cualquier pantalla (D-056). */
export const NAV_RESUMEN: NavItem = { href: "/resumen", label: "Resultados", icon: "resultados" };

export function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
