"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import Link from "@/components/shared/enlace";
import { cn } from "@/lib/utils";

export const MENU_CARD = "flex min-h-20 w-full items-center gap-3.5 px-4 py-3.5 text-left";
const TOCABLE = "focus-inset transition-colors duration-150 hover:bg-surface active:bg-surface-strong";

/** Icono, qué es y qué hay adentro: lo mismo en toda tarjeta de menú. */
export function MenuCardText({ icon, title, sub, danger = false }: { icon: ReactNode; title: string; sub?: ReactNode; danger?: boolean }) {
  return (
    <>
      <span
        aria-hidden
        className={cn(
          "flex h-12 w-12 shrink-0 items-center justify-center rounded-md [&_svg]:h-6 [&_svg]:w-6",
          danger ? "bg-status-maintenance-bg text-status-maintenance-text" : "bg-ink text-paper"
        )}
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-body leading-snug font-semibold text-ink">{title}</span>
        {sub ? <span className="mt-0.5 block text-meta text-text-3">{sub}</span> : null}
      </span>
    </>
  );
}

interface MenuCardProps {
  icon: ReactNode;
  title: string;
  sub?: ReactNode;
  /** Lleva a otra pantalla. */
  href?: string;
  /** O se abre ahí mismo. */
  children?: ReactNode;
}

/** Tarjeta de menú (D-056): cada tema en su tarjeta, y el detalle solo al tocarla. */
export function MenuCard({ icon, title, sub, href, children }: MenuCardProps) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const text = <MenuCardText icon={icon} title={title} sub={sub} />;
  const box = "overflow-hidden rounded-lg bg-paper shadow-card";
  if (href) {
    return (
      <Link href={href} className={cn(box, MENU_CARD, TOCABLE)}>
        {text}
        <ChevronRight aria-hidden className="h-5 w-5 shrink-0 text-text-3" />
      </Link>
    );
  }
  if (!children) return <div className={cn(box, MENU_CARD)}>{text}</div>;
  return (
    <div className={box}>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)} className={cn(MENU_CARD, TOCABLE)}>
        {text}
        <ChevronDown aria-hidden className={cn("h-5 w-5 shrink-0 text-text-3 transition-transform duration-150", open && "rotate-180")} />
      </button>
      <div id={id} hidden={!open} className="border-t border-divider">
        {children}
      </div>
    </div>
  );
}
