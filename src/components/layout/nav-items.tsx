import { ArrowDownLeft, ArrowUpRight, Calculator, ChartNoAxesColumn, House, Users, type LucideProps } from "lucide-react";

/** Excavadora de perfil: oruga, cabina, brazo y balde. Mismo trazo que los demás iconos. */
export function MachineNavIcon({ className, strokeWidth }: LucideProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      stroke="currentColor"
      strokeWidth={strokeWidth ?? 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <rect x="2" y="17" width="13" height="4" rx="2" />
      <path d="M4 17v-6.5h4.5L11 14v3" />
      <path d="M10 12.5 15 4l5.5 6" />
      <path d="M20.5 10 22 14.5h-5z" />
    </svg>
  );
}

/** Navegación principal (D-009). El "＋ Anotar" va en medio de Cobros y Pagos. */
export const NAV_MAIN = [
  { href: "/dashboard", label: "Inicio", icon: House, also: [] },
  // En el celular, Clientes vive dentro de Cobros y Cotizar dentro de Máquinas.
  { href: "/cobros", label: "Cobros", icon: ArrowDownLeft, also: ["/clientes"] },
  { href: "/pagos", label: "Pagos", icon: ArrowUpRight, also: [] },
  { href: "/maquinas", label: "Máquinas", icon: MachineNavIcon, also: ["/presupuesto"] },
] as const;

/** Solo en la barra lateral de escritorio. Cotizar no lo ve el contador. */
export const NAV_SECONDARY = [
  { href: "/resumen", label: "Resultados", icon: ChartNoAxesColumn, writeOnly: false },
  { href: "/clientes", label: "Clientes", icon: Users, writeOnly: false },
  { href: "/presupuesto", label: "Cotizar", icon: Calculator, writeOnly: true },
] as const;

/** Quinta pestaña del contador (no tiene "＋ Anotar"): su pantalla principal (objeción 4 de agy). */
export const NAV_RESUMEN = { href: "/resumen", label: "Resultados", icon: ChartNoAxesColumn, also: [] } as const;

export function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
