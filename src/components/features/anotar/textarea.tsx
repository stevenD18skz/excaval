import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** Área de texto con el mismo borde y foco que los demás campos. */
export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      rows={3}
      className={cn(
        "w-full border border-border-control bg-paper px-3.5 py-3 text-field text-ink outline-none placeholder:text-text-3 focus-visible:ring-2 focus-visible:ring-ink",
        className
      )}
      {...props}
    />
  );
}
