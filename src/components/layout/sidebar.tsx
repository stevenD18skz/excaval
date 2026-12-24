"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronUp, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useExcavalData } from "@/lib/excaval/data-context";
import { ROLE_LABEL, canWrite } from "@/lib/excaval/data";
import { usePanel } from "@/components/features/anotar/panel-context";
import { Brand } from "./brand";
import { HazardTape } from "./hazard-tape";
import { NAV_MAIN, NAV_SECONDARY, isActive } from "./nav-items";

/** Barra lateral de escritorio (D-009): "＋ Anotar" arriba, luego las secciones. */
export function Sidebar({ className }: { className?: string }) {
  const pathname = usePathname();
  const me = useExcavalData((d) => d.me);
  const { open } = usePanel();
  const writer = canWrite(me.role);

  const link = (href: string, label: string, Icon: (typeof NAV_MAIN)[number]["icon"]) => {
    const active = isActive(pathname, href);
    return (
      <Link
        key={href}
        href={href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "focus-inset mx-3 flex min-h-12 items-center gap-3 rounded-md px-3 py-2 text-body transition-colors duration-150",
          active ? "bg-ink-soft font-semibold text-accent-500" : "font-medium text-text-on-dark hover:bg-ink-soft hover:text-paper"
        )}
      >
        <Icon className="h-5 w-5" strokeWidth={active ? 2.1 : 1.8} aria-hidden />
        {label}
      </Link>
    );
  };

  return (
    <aside className={cn("flex w-[240px] shrink-0 flex-col bg-ink pt-6 pb-4 text-paper", className)}>
      <div className="px-6 pb-4">
        <Brand className="text-title" />
      </div>
      <HazardTape className="h-2" />

      {writer ? (
        <div className="px-3 pt-4 pb-2">
          <button
            type="button"
            onClick={() => open({ kind: "menu" })}
            className="flex min-h-14 w-full items-center justify-center gap-2 rounded-md bg-accent-500 text-body font-bold text-ink transition-colors duration-150 hover:bg-accent-400 active:bg-accent-600"
          >
            <Plus aria-hidden className="h-5 w-5" strokeWidth={2.4} /> Anotar
          </button>
        </div>
      ) : null}

      <nav aria-label="Menú principal" className="flex flex-col gap-1 py-2">
        {NAV_MAIN.map(({ href, label, icon }) => link(href, label, icon))}
        <div className="mx-6 my-2 border-t border-ink-line" />
        {NAV_SECONDARY.filter((i) => writer || !i.writeOnly).map(({ href, label, icon }) => link(href, label, icon))}
      </nav>

      <div className="mt-auto px-3">
        <button
          type="button"
          onClick={() => open({ kind: "perfil" })}
          className="flex min-h-14 w-full items-center justify-between gap-2 rounded-md px-3 text-left transition-colors duration-150 hover:bg-ink-soft"
        >
          <span className="flex flex-col">
            <span className="text-meta font-semibold text-paper">{me.name}</span>
            <span className="text-label text-text-on-dark">{ROLE_LABEL[me.role]}</span>
          </span>
          <ChevronUp aria-hidden className="h-5 w-5 text-text-on-dark" />
        </button>
      </div>
    </aside>
  );
}
