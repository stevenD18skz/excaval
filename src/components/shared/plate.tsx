import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PlateProps {
  children: ReactNode;
  /** `lg` en las listas de máquinas (mismo ancho, para que los nombres queden alineados). */
  size?: "sm" | "lg";
  className?: string;
}

/** Placa como las de verdad: amarilla, borde y letra negra. SOLO placas de máquina (EX-01, VQ-02). Los códigos de factura y categoría no van en placa (D-012). */
export function Plate({ children, size = "sm", className }: PlateProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-sm bg-accent-400 px-2 font-heading font-bold tracking-[.05em] whitespace-nowrap text-ink uppercase ring-[1.5px] ring-ink ring-inset",
        size === "lg" ? "min-w-[72px] py-2 text-body leading-none" : "min-h-7 text-meta",
        className
      )}
    >
      {children}
    </span>
  );
}
