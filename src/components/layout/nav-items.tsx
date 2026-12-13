import { ArrowDownLeft, ArrowUpRight, Calculator, FileSpreadsheet, Home, Users, type LucideProps } from "lucide-react";

export function MachineNavIcon({ className, strokeWidth }: LucideProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      strokeWidth={strokeWidth ?? 1.6}
      aria-hidden
    >
      <rect x="8" y="2" width="8" height="20" rx="4" stroke="currentColor" />
      <circle cx="12" cy="7" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="12" cy="17" r="1.3" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Navegación principal (D-009). El "＋ Anotar" va en medio de Cobros y Pagos. */
export const NAV_MAIN = [
  { href: "/dashboard", label: "Inicio", icon: Home, also: [] },
  // En el celular, Clientes vive dentro de Cobros y Cotizar dentro de Máquinas.
  { href: "/cobros", label: "Cobros", icon: ArrowDownLeft, also: ["/clientes"] },
  { href: "/pagos", label: "Pagos", icon: ArrowUpRight, also: [] },
  { href: "/maquinas", label: "Máquinas", icon: MachineNavIcon, also: ["/presupuesto"] },
] as const;

/** Solo en la barra lateral de escritorio. Cotizar no lo ve el contador. */
export const NAV_SECONDARY = [
  { href: "/resumen", label: "Resumen del mes", icon: FileSpreadsheet, writeOnly: false },
  { href: "/clientes", label: "Clientes", icon: Users, writeOnly: false },
  { href: "/presupuesto", label: "Cotizar", icon: Calculator, writeOnly: true },
] as const;

/** Quinta pestaña del contador (no tiene "＋ Anotar"): su pantalla principal (objeción 4 de agy). */
export const NAV_RESUMEN = { href: "/resumen", label: "Resumen", icon: FileSpreadsheet, also: [] } as const;

export function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
