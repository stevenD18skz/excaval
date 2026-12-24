import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** Área de texto con el mismo borde y foco que los demás campos. */
export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      rows={3}
      className={cn(
        "w-full rounded-md border border-border-control bg-paper px-3.5 py-3 text-field text-ink placeholder:text-text-4",
        className
      )}
      {...props}
    />
  );
}
