import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { BellButton, SearchButton } from "./header-actions";

interface DesktopTopbarProps {
  title: string;
  actions?: ReactNode;
  className?: string;
}

/** Barra de título de escritorio, con el buscador y la campana a la derecha. */
export function DesktopTopbar({ title, actions, className }: DesktopTopbarProps) {
  return (
    <header className={cn("sticky top-0 z-20 flex items-center justify-between gap-4 bg-accent-500 px-6 py-4", className)}>
      <h1 className="text-title font-extrabold tracking-[-.01em] text-ink">{title}</h1>
      <div className="flex items-center gap-2">
        {actions}
        <SearchButton variant="field" />
        <BellButton withLabel />
      </div>
    </header>
  );
}
