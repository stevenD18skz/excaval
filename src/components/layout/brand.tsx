import { cn } from "@/lib/utils";

/** EXCAVAL en amarillo sobre negro: la marca de siempre (D-001, D-051). Solo va sobre negro. */
export function Brand({ size = "md", className }: { size?: "sm" | "md" | "lg"; className?: string }) {
  return (
    <span
      className={cn(
        "block w-fit font-heading leading-none font-bold tracking-[.12em] text-accent-500",
        size === "lg" ? "text-hero" : size === "sm" ? "text-body" : "text-figure",
        className
      )}
    >
      EXCAVAL
    </span>
  );
}
