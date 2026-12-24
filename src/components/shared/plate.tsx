import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PlateProps {
  children: ReactNode;
  /** `lg` en las listas de máquinas (mismo ancho, para que los nombres queden alineados). */
  size?: "sm" | "lg";
  className?: string;
}

/** Placa tipo chapa: SOLO placas de máquina (EX-01, VQ-02). Los códigos de factura y categoría no van en placa (D-012). */
export function Plate({ children, size = "sm", className }: PlateProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-sm bg-ink px-2 font-extrabold text-accent-500 tracking-[.02em] whitespace-nowrap uppercase",
        size === "lg" ? "min-w-[76px] py-1.5 text-body" : "py-0.5 text-label",
        className
      )}
    >
      {children}
    </span>
  );
}
