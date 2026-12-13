"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronUp, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useExcavalData } from "@/lib/excaval/data-context";
import { ROLE_LABEL, canWrite } from "@/lib/excaval/data";
import { usePanel } from "@/components/features/anotar/panel-context";
import { NAV_MAIN, NAV_SECONDARY, isActive } from "./nav-items";
import { HazardTape } from "./hazard-tape";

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
          "flex min-h-12 items-center gap-3 border-l-[3px] px-4 py-2 text-body font-semibold hover:text-paper",
          active ? "border-accent-500 bg-ink-soft text-paper" : "border-transparent text-nav-inactive"
        )}
      >
        <Icon className="h-5 w-5" strokeWidth={1.8} aria-hidden />
        {label}
      </Link>
    );
  };

  return (
    <aside className={cn("flex w-[240px] shrink-0 flex-col bg-ink py-[18px] pb-4", className)}>
      <div className="border-b border-ink-line px-[18px] pb-4">
        <div className="font-heading text-[22px] font-semibold tracking-[.14em] text-accent-500">EXCAVAL</div>
        <div className="mt-1 text-label font-semibold text-text-on-dark">Rionegro</div>
      </div>

      {writer ? (
        <div className="px-[18px] pt-4">
          <button
            type="button"
            onClick={() => open({ kind: "menu" })}
            className="flex min-h-14 w-full items-center justify-center gap-2 bg-accent-500 text-body font-bold text-ink hover:bg-accent-400"
          >
            <Plus aria-hidden className="h-5 w-5" strokeWidth={2.4} /> Anotar
          </button>
        </div>
      ) : null}

      <nav aria-label="Menú principal" className="flex flex-col py-2">
        {NAV_MAIN.map(({ href, label, icon }) => link(href, label, icon))}
        <div className="my-2 border-t border-ink-line" />
        {NAV_SECONDARY.filter((i) => writer || !i.writeOnly).map(({ href, label, icon }) => link(href, label, icon))}
      </nav>

      <div className="mt-auto border-t border-ink-line">
        <HazardTape />
        <button
          type="button"
          onClick={() => open({ kind: "perfil" })}
          className="flex min-h-14 w-full items-center justify-between gap-2 px-[18px] pt-3 text-left hover:bg-ink-soft"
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
