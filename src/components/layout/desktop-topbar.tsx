import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { BellButton, SearchButton } from "./header-actions";

interface DesktopTopbarProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  className?: string;
}

/** Barra de título de escritorio, con el buscador y la campana a la derecha. */
export function DesktopTopbar({ title, subtitle, actions, className }: DesktopTopbarProps) {
  return (
    <header className={cn("sticky top-0 z-20 flex min-h-20 items-center justify-between gap-4 bg-ink px-8 py-3 text-paper", className)}>
      <div className="min-w-0">
        <h1 className="text-title leading-none font-bold">{title}</h1>
        {subtitle ? <p className="mt-1 text-label text-text-on-dark">{subtitle}</p> : null}
      </div>
      <div className="flex items-center gap-2">
        {actions}
        <SearchButton variant="field" />
        <BellButton withLabel />
      </div>
    </header>
  );
}
