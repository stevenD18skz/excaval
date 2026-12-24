import { cn } from "@/lib/utils";
import type { MachineStatus } from "@/lib/excaval/types";

const LAMPS: { status: MachineStatus; on: string }[] = [
  { status: "WORKING", on: "bg-chart-ok-dark" },
  { status: "AVAILABLE", on: "bg-accent-500" },
  { status: "MAINTENANCE", on: "bg-chart-loss-dark" },
];

/** El semáforo de la máquina: verde trabajando, amarillo disponible, rojo en taller. La palabra va siempre al lado (D-052). */
export function TrafficLight({ status, size = "md", className }: { status: MachineStatus; size?: "md" | "lg"; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("inline-flex shrink-0 flex-col items-center justify-around rounded-md bg-ink", size === "lg" ? "gap-2.5 p-2.5" : "gap-1.5 p-2", className)}
    >
      {LAMPS.map((l) => {
        const active = l.status === status;
        return (
          <span
            key={l.status}
            className={cn(
              "block rounded-full",
              size === "lg" ? "h-9 w-9" : "h-5 w-5",
              active ? cn(l.on, "ring-2 ring-paper/70") : "bg-[var(--status-off)]"
            )}
          />
        );
      })}
    </span>
  );
}
