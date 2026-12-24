"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface ListGroupProps {
  title?: ReactNode;
  /** Subtotal o conteo, a la derecha del título. */
  meta?: ReactNode;
  tone?: "default" | "danger";
  children: ReactNode;
  className?: string;
}

/** Un grupo: título con su subtotal y una sola superficie blanca con filas, en vez de una caja por dato. */
export function ListGroup({ title, meta, tone = "default", children, className }: ListGroupProps) {
  return (
    <section className={className}>
      {title ? (
        <div className="mb-2 flex break-after-avoid items-baseline justify-between gap-3 px-1">
          <h2 className={cn("text-section font-bold", tone === "danger" ? "text-status-maintenance-text" : "text-ink")}>{title}</h2>
          {meta ? <span className="tabular shrink-0 text-meta font-semibold text-text-2">{meta}</span> : null}
        </div>
      ) : null}
      <ul className="divide-y divide-divider overflow-hidden rounded-lg bg-paper">{children}</ul>
    </section>
  );
}

const VISIBLE = 5;

/** Lo que no urge: muestra 5 filas y el resto al pedirlo, para que no entierre lo demás. */
export function CollapsibleGroup({ title, meta, items }: { title: ReactNode; meta?: ReactNode; items: ReactNode[] }) {
  const [all, setAll] = useState(false);
  if (items.length === 0) return null;
  // Esconder una sola fila no ahorra nada: se muestra.
  const shown = all || items.length <= VISIBLE + 1 ? items : items.slice(0, VISIBLE);
  return (
    <ListGroup title={title} meta={meta}>
      {shown}
      {shown.length < items.length ? (
        <li>
          <button
            type="button"
            onClick={() => setAll(true)}
            className="focus-inset min-h-14 w-full px-4 text-left text-body font-semibold text-ink underline underline-offset-4 hover:bg-surface"
          >
            Ver {items.length - shown.length} más
          </button>
        </li>
      ) : null}
    </ListGroup>
  );
}

const NOTE_TONE = {
  danger: "font-semibold text-status-maintenance-text",
  warn: "font-semibold text-accent-ink",
  good: "font-semibold text-status-working-text",
  plain: "text-text-2",
} as const;

export type NoteTone = keyof typeof NOTE_TONE;

interface ListRowProps {
  href?: string;
  onClick?: () => void;
  leading?: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  /** Sin recortar a dos renglones (el reporte de una falla se lee completo). */
  subFull?: boolean;
  /** Lo que hay que saber: "Venció hace 9 días". */
  note?: ReactNode;
  noteTone?: NoteTone;
  amount?: ReactNode;
  amountSub?: ReactNode;
  amountClassName?: string;
  /** Debajo de la fila, fuera del enlace: máximo una acción (D-044). */
  action?: ReactNode;
  className?: string;
  /** Clases del <li> (p. ej. esconderlo en pantalla y mostrarlo al imprimir). */
  itemClassName?: string;
}

/** La placa y el teléfono no se parten entre dos renglones, y ningún renglón empieza por "·". */
function keep(text: ReactNode): ReactNode {
  return typeof text === "string"
    ? text.replaceAll(" · ", "\u00a0· ").replace(/\b([A-Z]{2,3})-(\d)/g, "$1\u2060-\u2060$2").replace(/\b(\d{3}) (\d{3}) (\d{4})\b/g, "$1\u00a0$2\u00a0$3")
    : text;
}

/** Fila que se toca completa y abre el detalle. */
export function ListRow({
  href,
  onClick,
  leading,
  title,
  sub,
  subFull,
  note,
  noteTone = "plain",
  amount,
  amountSub,
  amountClassName,
  action,
  className,
  itemClassName,
}: ListRowProps) {
  const inner = (
    <>
      {leading}
      <span className="min-w-0 flex-1">
        <span className={cn("text-body leading-snug font-bold text-ink", typeof title === "string" ? "line-clamp-2" : "block")}>{keep(title)}</span>
        {sub ? <span className={cn("mt-0.5 text-meta text-text-2", subFull ? "block" : "line-clamp-2")}>{keep(sub)}</span> : null}
        {note ? <span className={cn("mt-0.5 block text-meta", NOTE_TONE[noteTone])}>{keep(note)}</span> : null}
      </span>
      {amount ? (
        <span className="shrink-0 text-right">
          <span className={cn("tabular block text-body leading-snug font-bold whitespace-nowrap text-ink", amountClassName)}>{amount}</span>
          {amountSub ? <span className="tabular mt-0.5 block text-label text-text-2">{amountSub}</span> : null}
        </span>
      ) : null}
      {href || onClick ? <ChevronRight aria-hidden className="-mr-1.5 h-5 w-5 shrink-0 self-center text-text-3 print:hidden" strokeWidth={2} /> : null}
    </>
  );
  const cls = cn(
    "flex min-h-16 w-full items-start gap-3 px-4 py-3 text-left print:min-h-0 print:py-1.5",
    (href || onClick) && "focus-inset transition-colors duration-150 hover:bg-surface active:bg-accent-100",
    className
  );
  return (
    <li className={cn("break-inside-avoid", action && "lg:flex lg:items-center", itemClassName)}>
      {href ? (
        <Link href={href} className={cls}>
          {inner}
        </Link>
      ) : onClick ? (
        <button type="button" onClick={onClick} className={cls}>
          {inner}
        </button>
      ) : (
        <div className={cls}>{inner}</div>
      )}
      {action ? <div className="px-4 pb-4 lg:w-72 lg:shrink-0 lg:py-3 lg:pl-0">{action}</div> : null}
    </li>
  );
}
