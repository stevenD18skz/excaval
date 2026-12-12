"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { useExcavalStore } from "@/lib/excaval/store";
import { showActionToast } from "./action-toast";
import { NAV_ITEMS } from "./nav-items";
import { LogoutButton } from "./logout-button";
import { HazardTape } from "./hazard-tape";
import { formatLongDate, today } from "@/lib/excaval/dates";

function isActive(pathname: string, href: string) {
  return pathname.startsWith(href);
}

/** Barra lateral fija de escritorio, 216px — reemplaza el nav inferior a partir de `lg`. */
export function Sidebar({ className }: { className?: string }) {
  const pathname = usePathname();
  const resetDemo = useExcavalStore((s) => s.resetDemo);

  function handleReset() {
    resetDemo();
    showActionToast("Demostración reiniciada: volvieron los datos de ejemplo.");
  }

  return (
    <aside
      className={cn(
        "flex w-[216px] shrink-0 flex-col bg-ink py-[18px] pb-4",
        className
      )}
    >
      <div className="border-b border-ink-line px-[18px] pb-4">
        <div className="font-heading text-[22px] font-semibold tracking-[.14em] text-accent-500">
          EXCAVAL
        </div>
        <div className="mt-1 font-heading text-[11px] font-semibold tracking-[.14em] text-text-4 uppercase">
          Gerencia · Rionegro
        </div>
      </div>

      <nav className="flex flex-col py-2">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex min-h-11 items-center gap-2.5 border-l-[3px] px-4 py-[11px] font-heading text-sm font-semibold tracking-[.08em] uppercase hover:text-paper",
                active
                  ? "border-accent-500 bg-ink-soft text-paper"
                  : "border-transparent text-nav-inactive"
              )}
            >
              <Icon className="h-4 w-4" strokeWidth={1.6} />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto border-t border-ink-line">
        <HazardTape />
        <p className="px-[18px] pt-3 text-[11px] text-text-4">
          Datos de ejemplo · hoy {formatLongDate(today())}
        </p>
        <button
          type="button"
          onClick={handleReset}
          className="mt-2 flex items-center gap-1.5 px-[18px] pb-1 font-heading text-[10.5px] font-semibold tracking-[.06em] text-nav-inactive uppercase hover:text-accent-500"
        >
          <RotateCcw className="h-3 w-3" strokeWidth={1.8} />
          Reiniciar simulación
        </button>
        <LogoutButton className="mt-1.5" />
      </div>
    </aside>
  );
}
