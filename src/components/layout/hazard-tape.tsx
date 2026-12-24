import { cn } from "@/lib/utils";

/** Cinta de peligro: la firma de EXCAVAL, la misma del ícono de la app. Una por pantalla, donde termina lo negro (D-051). */
export function HazardTape({ className }: { className?: string }) {
  return <div aria-hidden className={cn("hazard-tape h-2.5 w-full shrink-0", className)} />;
}
