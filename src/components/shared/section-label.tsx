import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SectionLabelProps {
  children: ReactNode;
  /** A la derecha del título: subtotal o enlace. */
  trailing?: ReactNode;
  /** Nivel de encabezado para lectores de pantalla. Por defecto h2. */
  as?: "h2" | "h3" | "p";
  className?: string;
}

/** Título de sección. Va sobre el suelo gris, fuera de la superficie blanca que nombra. */
export function SectionLabel({ children, trailing, as: Tag = "h2", className }: SectionLabelProps) {
  return (
    <div className={cn("flex items-baseline justify-between gap-3", className)}>
      <Tag className="text-section font-semibold tracking-[-.01em] text-ink">{children}</Tag>
      {trailing}
    </div>
  );
}
