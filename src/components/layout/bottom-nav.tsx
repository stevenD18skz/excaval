"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "./nav-items";

function isActive(pathname: string, href: string) {
  return pathname.startsWith(href);
}

/** Nav inferior fijo, 5 botones — chrome compartido de las pantallas móviles. */
export function BottomNav({ className }: { className?: string }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Menú principal"
      className={cn(
        "fixed inset-x-0 bottom-0 z-30 flex border-t-[3px] border-accent-500 bg-ink pb-[env(safe-area-inset-bottom)]",
        className
      )}
    >
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-16 flex-1 flex-col items-center justify-center gap-1 py-2",
              active ? "bg-ink-soft text-accent-500" : "text-nav-inactive"
            )}
          >
            <Icon className="h-6 w-6" strokeWidth={1.8} aria-hidden />
            {/* Única excepción de 13px (DISENO §3): 5 pestañas a 375px. */}
            <span className="text-nav font-semibold">
              {label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
