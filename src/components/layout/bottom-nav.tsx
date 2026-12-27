"use client";

import Link from "@/components/shared/enlace";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { ExcavalIcon } from "@/components/icons/excaval-icon";
import { usePanel } from "@/components/features/anotar/panel-context";
import { useExcavalData } from "@/lib/excaval/data-context";
import { canWrite } from "@/lib/excaval/data";
import { NAV_MAIN, NAV_RESUMEN, isActive } from "./nav-items";

/**
 * Nav inferior (D-009, D-056): Inicio · Cobros · Pagos · [＋ Anotar] · Máquinas · Resultados.
 * El contador solo consulta: sin "＋ Anotar", quedan 5 pestañas. El ancho sale del nombre: así caben enteros a 320px.
 */
export function BottomNav({ className }: { className?: string }) {
  const pathname = usePathname();
  const { open } = usePanel();
  const role = useExcavalData((d) => d.me.role);
  const writer = canWrite(role);

  const tab = ({ href, label, icon, also = [] }: (typeof NAV_MAIN)[number]) => {
    const active = [href, ...also].some((h) => isActive(pathname, h));
    return (
      <Link
        key={href}
        href={href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "focus-inset relative flex min-h-[68px] flex-auto flex-col items-center justify-center gap-1 transition-colors duration-150 active:bg-ink-line",
          active ? "bg-ink-soft text-accent-500" : "text-text-on-dark"
        )}
      >
        {active ? <span aria-hidden className="absolute inset-x-0 top-0 h-[3px] bg-accent-500" /> : null}
        <ExcavalIcon name={icon} className={active ? "text-paper" : "[--icon-2:var(--text-on-dark)]"} />
        {/* Única excepción de 13px (DISENO §3): 6 botones a 320px. */}
        <span className={cn("text-nav", active ? "font-bold" : "font-medium")}>{label}</span>
      </Link>
    );
  };

  return (
    <nav
      aria-label="Menú principal"
      className={cn(
        "fixed inset-x-0 bottom-0 z-30 flex bg-ink pb-[env(safe-area-inset-bottom)]",
        className
      )}
    >
      {NAV_MAIN.slice(0, 3).map(tab)}
      {writer ? (
        <button
          type="button"
          onClick={() => open({ kind: "menu" })}
          className="focus-inset flex min-h-[68px] flex-auto flex-col items-center justify-center gap-0.5 bg-accent-500 text-ink transition-colors duration-150 hover:bg-accent-400 active:bg-accent-600"
        >
          <Plus className="h-7 w-7" strokeWidth={2.6} aria-hidden />
          <span className="text-nav font-bold">Anotar</span>
        </button>
      ) : null}
      {NAV_MAIN.slice(3).map(tab)}
      {tab(NAV_RESUMEN)}
    </nav>
  );
}
