"use client";

import { Children, useId, useState, type ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { GroupHeader } from "./list";
import { ProgressBar } from "./progress-bar";

const VISIBLE = 4;

/** Grupo de tarjetas: una por pago o factura. `limit` deja las primeras y guarda el resto en "Ver más". */
export function CardGroup({
  title,
  meta,
  tone = "default",
  limit = false,
  children,
}: {
  title?: ReactNode;
  meta?: ReactNode;
  tone?: "default" | "danger";
  limit?: boolean;
  children: ReactNode;
}) {
  const [all, setAll] = useState(false);
  const items = Children.toArray(children);
  if (items.length === 0) return null;
  // Esconder una sola tarjeta no ahorra nada: se muestra.
  const shown = !limit || all || items.length <= VISIBLE + 1 ? items : items.slice(0, VISIBLE);
  return (
    <section>
      {title ? <GroupHeader title={title} meta={meta} tone={tone} /> : null}
      <ul className="grid grid-cols-1 gap-2.5 lg:grid-cols-2 lg:gap-3">{shown}</ul>
      {shown.length < items.length ? (
        <button
          type="button"
          onClick={() => setAll(true)}
          className="mt-2.5 min-h-12 w-full rounded-md text-body font-semibold text-ink transition-colors duration-150 hover:bg-surface-strong active:bg-surface-strong"
        >
          Ver {items.length - shown.length} más
        </button>
      ) : null}
    </section>
  );
}

interface ItemCardProps {
  href?: string;
  onClick?: () => void;
  leading?: ReactNode;
  title: string;
  /** Qué es, en un renglón. Completo en la ficha. */
  sub?: ReactNode;
  amount: ReactNode;
  /** Etiquetas: placa, cuándo vence, si se repite. */
  chips?: ReactNode;
  progress?: { pct: number; text: string; tone?: "in" | "out" };
  /** La acción que la resuelve: máximo una (D-044). */
  action?: ReactNode;
  foot?: ReactNode;
}

/**
 * Un pago o una factura (D-050). Arriba quién y cuánto; en medio, etiquetas que
 * se leen de un vistazo; abajo, la acción. Tocar la tarjeta abre la ficha.
 */
export function ItemCard({ href, onClick, leading, title, sub, amount, chips, progress, action, foot }: ItemCardProps) {
  const id = useId();
  const names = `${id}-t ${id}-a ${id}-c`;
  const cover =
    "absolute inset-0 rounded-lg transition-colors duration-150 hover:bg-ink/[.025] active:bg-ink/[.06]";
  return (
    <li className="relative flex flex-col gap-3 rounded-lg bg-paper p-4 shadow-card">
      {href ? (
        <Link href={href} aria-labelledby={names} className={cover} />
      ) : onClick ? (
        <button type="button" onClick={onClick} aria-labelledby={names} className={cover} />
      ) : null}
      <div className="flex items-center gap-3">
        {leading}
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <p id={`${id}-t`} className="line-clamp-2 min-w-0 text-body leading-snug font-semibold text-ink">
              {title}
            </p>
            <p id={`${id}-a`} className="tabular shrink-0 text-section leading-snug font-bold whitespace-nowrap text-ink">
              {amount}
            </p>
          </div>
          {sub ? <p className="mt-0.5 truncate text-meta text-text-3">{sub}</p> : null}
        </div>
      </div>
      {progress ? (
        <div>
          <ProgressBar pct={progress.pct} tone={progress.tone} />
          <p className="tabular mt-1.5 text-label text-text-2">{progress.text}</p>
        </div>
      ) : null}
      <div className={cn("flex items-end justify-between gap-3", !chips && !action && "hidden")}>
        <div id={`${id}-c`} className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 self-center">
          {chips}
        </div>
        {action ? <div className="relative shrink-0">{action}</div> : null}
      </div>
      {foot}
    </li>
  );
}

/** Etiqueta neutra: un dato corto que no es un estado ("Cada mes", "Combustible"). */
export function Chip({ icon, children, className }: { icon?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex min-h-7 max-w-full items-center gap-1.5 rounded-sm bg-surface px-2 text-label font-medium text-text-2 ring-1 ring-divider ring-inset [&_svg]:h-4 [&_svg]:w-4 [&_svg]:shrink-0",
        className
      )}
    >
      {icon}
      <span className="truncate">{children}</span>
    </span>
  );
}

/** Iniciales de la empresa: ancla para encontrarla en la lista. */
export function InitialsTile({ name }: { name: string }) {
  const words = name
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 || /^[A-ZÁÉÍÓÚÑ]/.test(w));
  const text = ((words[0]?.[0] ?? "") + (words[1]?.[0] ?? "")).toUpperCase() || "?";
  return (
    <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-ink font-heading text-section font-bold text-accent-500">
      {text}
    </span>
  );
}
