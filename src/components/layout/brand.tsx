import { cn } from "@/lib/utils";

/** La marca va en una placa, como las de las máquinas: amarilla, con borde y letra negra (D-050). */
export function Brand({ size = "md", className }: { size?: "md" | "lg"; className?: string }) {
  return (
    <span
      className={cn(
        "inline-block w-fit rounded-sm bg-accent-500 font-extrabold tracking-[.04em] text-ink ring-1 ring-ink/70 ring-inset",
        size === "lg" ? "px-3.5 py-2 text-figure leading-none" : "px-2.5 py-1.5 text-body leading-none",
        className
      )}
    >
      EXCAVAL
    </span>
  );
}
