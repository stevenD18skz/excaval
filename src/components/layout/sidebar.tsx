"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useExcavalData } from "@/lib/excaval/data-context";
import { ROLE_LABEL } from "@/lib/excaval/data";
import { NAV_ITEMS } from "./nav-items";
import { LogoutButton } from "./logout-button";
import { HazardTape } from "./hazard-tape";

function isActive(pathname: string, href: string) {
  return pathname.startsWith(href);
}

/** Barra lateral fija de escritorio, 216px — reemplaza el nav inferior a partir de `lg`. */
export function Sidebar({ className }: { className?: string }) {
  const pathname = usePathname();
  const me = useExcavalData((d) => d.me);

  return (
    <aside
      className={cn(
        "flex w-[232px] shrink-0 flex-col bg-ink py-[18px] pb-4",
        className
      )}
    >
      <div className="border-b border-ink-line px-[18px] pb-4">
        <div className="font-heading text-[22px] font-semibold tracking-[.14em] text-accent-500">
          EXCAVAL
        </div>
        <div className="mt-1 text-label font-semibold text-text-on-dark">Gerencia · Rionegro</div>
      </div>

      <nav aria-label="Menú principal" className="flex flex-col py-2">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-12 items-center gap-3 border-l-[3px] px-4 py-2 text-body font-semibold hover:text-paper",
                active
                  ? "border-accent-500 bg-ink-soft text-paper"
                  : "border-transparent text-nav-inactive"
              )}
            >
              <Icon className="h-5 w-5" strokeWidth={1.8} aria-hidden />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto border-t border-ink-line">
        <HazardTape />
        <p className="px-[18px] pt-3 text-meta font-semibold text-paper">{me.name}</p>
        <p className="px-[18px] text-label text-text-on-dark">{ROLE_LABEL[me.role]}</p>
        <LogoutButton />
      </div>
    </aside>
  );
}
