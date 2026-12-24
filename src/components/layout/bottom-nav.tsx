"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { usePanel } from "@/components/features/anotar/panel-context";
import { useExcavalData } from "@/lib/excaval/data-context";
import { canWrite } from "@/lib/excaval/data";
import { NAV_MAIN, NAV_RESUMEN, isActive } from "./nav-items";

/**
 * Nav inferior (D-009): Inicio · Cobros · [＋ Anotar] · Pagos · Máquinas.
 * El contador solo consulta: sin "＋ Anotar", quedan 4 pestañas.
 */
export function BottomNav({ className }: { className?: string }) {
  const pathname = usePathname();
  const { open } = usePanel();
  const role = useExcavalData((d) => d.me.role);
  const writer = canWrite(role);

  const tab = ({ href, label, icon: Icon, also }: (typeof NAV_MAIN)[number] | typeof NAV_RESUMEN) => {
    const active = [href, ...also].some((h) => isActive(pathname, h));
    return (
      <Link
        key={href}
        href={href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "focus-inset group flex min-h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-md py-1.5",
          active ? "text-ink" : "text-text-3"
        )}
      >
        <span
          className={cn(
            "flex h-8 w-14 items-center justify-center rounded-full transition-colors duration-150",
            active ? "bg-surface-strong" : "group-hover:bg-surface group-active:bg-surface-strong"
          )}
        >
          <Icon className="h-6 w-6" strokeWidth={active ? 2.1 : 1.7} aria-hidden />
        </span>
        {/* Única excepción de 13px (DISENO §3): 5 pestañas a 375px. */}
        <span className={cn("text-nav", active ? "font-bold" : "font-medium")}>{label}</span>
      </Link>
    );
  };

  return (
    <nav
      aria-label="Menú principal"
      className={cn(
        "fixed inset-x-0 bottom-0 z-30 flex border-t border-divider bg-paper px-1 pb-[env(safe-area-inset-bottom)]",
        className
      )}
    >
      {NAV_MAIN.slice(0, 2).map(tab)}
      {writer ? (
        <button
          type="button"
          onClick={() => open({ kind: "menu" })}
          className="focus-inset group flex min-h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-md py-1.5 text-ink"
        >
          <span className="flex h-8 w-14 items-center justify-center rounded-full bg-accent-500 transition-colors duration-150 group-hover:bg-accent-400 group-active:bg-accent-600">
            <Plus className="h-6 w-6" strokeWidth={2.4} aria-hidden />
          </span>
          <span className="text-nav font-bold">Anotar</span>
        </button>
      ) : null}
      {NAV_MAIN.slice(2).map(tab)}
      {writer ? null : tab(NAV_RESUMEN)}
    </nav>
  );
}
