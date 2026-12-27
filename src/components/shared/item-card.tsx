"use client";

import { Children, useState, type CSSProperties, type ReactNode } from "react";
import Link from "@/components/shared/enlace";
import { ScanSearch } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { GroupHeader, keep } from "./list";
import { ProgressBar } from "./progress-bar";

/** Grupo de tarjetas: una por pago o factura. `limit` deja las primeras y guarda el resto en "Ver más". */
export function CardGroup({
  title,
  meta,
  tone = "default",
  limit,
  min = 400,
  children,
}: {
  title?: ReactNode;
  meta?: ReactNode;
  tone?: "default" | "danger";
  limit?: number;
  /** Ancho mínimo de una tarjeta: de ahí sale cuántas caben por renglón. */
  min?: number;
  children: ReactNode;
}) {
  const [all, setAll] = useState(false);
  const items = Children.toArray(children);
  if (items.length === 0) return null;
  // Esconder una sola tarjeta no ahorra nada: se muestra.
  const shown = !limit || all || items.length <= limit + 1 ? items : items.slice(0, limit);
  return (
    <section>
      {title ? <GroupHeader title={title} meta={meta} tone={tone} /> : null}
      <ul className="cards" style={{ "--card": `${min}px` } as CSSProperties}>{shown}</ul>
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
  leading?: ReactNode;
  title: string;
  /** Qué es y de quién, completo. */
  sub?: ReactNode;
  amount: ReactNode;
  /** Qué significa la cifra: "falta por cobrar". */
  amountLabel?: string;
  /** Etiquetas: cuándo vence, placa, si se repite, quién lo anotó. */
  chips?: ReactNode;
  progress?: { pct: number; text: string; tone?: "in" | "out" };
  foot?: ReactNode;
  /** Lo que se puede hacer sin abrir nada (D-052). */
  actions?: ReactNode;
  /** Abre la ficha. Su botón cubre la tarjeta: tocar cualquier parte también la abre. */
  detail: { label: string; name: string; href?: string; onClick?: () => void };
}

/**
 * Una factura, un pago o un gasto, completo (D-052). Arriba quién y cuánto; en
 * medio, los datos que se leen de un vistazo; abajo, todas las acciones.
 */
export function ItemCard({ leading, title, sub, amount, amountLabel, chips, progress, foot, actions, detail }: ItemCardProps) {
  // La acción que toca hoy va llena o con borde; las demás, en gris y con su icono: todas siguen a la vista (D-053).
  const cover = cn(buttonVariants({ variant: "secondary" }), "bg-surface after:absolute after:inset-0 after:content-['']");
  const name = `${detail.label}: ${detail.name}`;
  return (
    <li className="@container relative flex flex-col gap-3 rounded-lg bg-paper p-4 shadow-card transition-shadow duration-150 hover:ring-1 hover:ring-ink">
      {/* En una tarjeta angosta el concepto va debajo, a todo el ancho. */}
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1.5 @md:grid-rows-[auto_1fr] @md:gap-y-0.5">
        <div className="@md:row-span-2">{leading}</div>
        <p className="text-body leading-snug font-semibold text-ink">{keep(title)}</p>
        {sub ? <p className="order-last col-span-3 text-meta text-text-3 @md:order-none @md:col-span-1 @md:col-start-2 @md:row-start-2">{keep(sub)}</p> : null}
        <div className="text-right @md:col-start-3 @md:row-span-2 @md:row-start-1">
          <p className="tabular font-heading text-section leading-tight font-bold whitespace-nowrap text-ink">{amount}</p>
          {amountLabel ? <p className="text-label text-text-3">{amountLabel}</p> : null}
        </div>
      </div>
      {progress ? (
        <div>
          <p className="tabular mb-1.5 flex items-baseline justify-between gap-3 text-label text-text-2">
            <span>{progress.text}</span>
            <span className="font-semibold">{progress.pct >= 100 ? 100 : Math.min(99, Math.round(progress.pct))}%</span>
          </p>
          <ProgressBar pct={progress.pct} tone={progress.tone} />
        </div>
      ) : null}
      {chips ? <div className="flex flex-wrap items-center gap-1.5">{chips}</div> : null}
      {foot}
      {/* Dos por renglón en una tarjeta angosta; todas en uno si caben. */}
      <div className="mt-auto flex flex-wrap gap-2 border-t border-divider pt-3 *:flex-1 *:basis-[calc(50%-4px)] *:px-2 [&>*]:text-meta *:not-data-detail:relative *:not-data-detail:z-10 @2xl:*:basis-0">
        {actions}
        {detail.href ? (
          <Link data-detail href={detail.href} aria-label={name} className={cover}>
            <ScanSearch aria-hidden /> {detail.label}
          </Link>
        ) : (
          <button data-detail type="button" onClick={detail.onClick} aria-label={name} className={cover}>
            <ScanSearch aria-hidden /> {detail.label}
          </button>
        )}
      </div>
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
export function InitialsTile({ name, size = "md" }: { name: string; size?: "md" | "lg" }) {
  const words = name
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 || /^[A-ZÁÉÍÓÚÑ]/.test(w));
  const text = ((words[0]?.[0] ?? "") + (words[1]?.[0] ?? "")).toUpperCase() || "?";
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-md bg-ink font-heading font-bold text-accent-500",
        size === "lg" ? "h-14 w-14 text-figure" : "h-11 w-11 text-section"
      )}
    >
      {text}
    </span>
  );
}
