import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SectionLabelProps {
  children: ReactNode;
  trailing?: ReactNode;
  tone?: "default" | "onDark";
  /** Nivel de encabezado para lectores de pantalla. Por defecto h2. */
  as?: "h2" | "h3" | "p";
  className?: string;
}

/** Título de sección: 14px, sentence case, peso 600, con la línea hairline del sistema. */
export function SectionLabel({
  children,
  trailing,
  tone = "default",
  as: Tag = "h2",
  className,
}: SectionLabelProps) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Tag
        className={cn(
          "text-label font-semibold whitespace-nowrap",
          tone === "onDark" ? "text-accent-500" : "text-text-2"
        )}
      >
        {children}
      </Tag>
      <span
        aria-hidden
        className={cn("h-px flex-1", tone === "onDark" ? "bg-ink-line" : "bg-divider")}
      />
      {trailing}
    </div>
  );
}
