import type { ReactNode } from "react";
import { BellButton, SearchButton } from "./header-actions";

interface DesktopTopbarProps {
  title: string;
  actions?: ReactNode;
}

/** Barra de título de escritorio, con la campana a la derecha. */
export function DesktopTopbar({ title, actions }: DesktopTopbarProps) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-divider px-6 py-4">
      <h1 className="font-heading text-title font-bold text-ink">{title}</h1>
      <div className="flex items-center gap-2">
        {actions}
        <SearchButton variant="field" />
        <BellButton tone="light" withLabel />
      </div>
    </div>
  );
}
