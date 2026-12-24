import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** Papel de cada color sobre el panel grafito. Siempre va junto a su palabra. */
export type HeroTone = "in" | "out" | "loss" | "rest" | "light";

const FILL: Record<HeroTone, string> = {
  in: "bg-chart-in-dark",
  out: "bg-chart-out-dark",
  loss: "bg-chart-loss-dark",
  rest: "bg-chart-rest-dark",
  light: "bg-paper",
};

export interface HeroPart {
  key: string;
  label: string;
  /** Lo que pesa en la barra. */
  amount: number;
  value: ReactNode;
  tone: HeroTone;
  /** Tocar la casilla filtra la lista de abajo (o lleva a otra pantalla). */
  onClick?: () => void;
  href?: string;
  active?: boolean;
}

/** Barra partida en tramos: qué tanto pesa cada parte. Las casillas de abajo dicen lo mismo en palabras. */
export function SplitBar({ parts, className }: { parts: { key: string; amount: number; tone: HeroTone }[]; className?: string }) {
  const visible = parts.filter((p) => p.amount > 0);
  if (visible.length === 0) return null;
  return (
    <span aria-hidden className={cn("flex h-2 gap-0.5", className)}>
      {visible.map((p) => (
        <span key={p.key} className={cn("block h-full min-w-1.5 rounded-full", FILL[p.tone])} style={{ flexGrow: p.amount, flexBasis: 0 }} />
      ))}
    </span>
  );
}

/** "$" más pequeño que la cifra: lo que se lee es el número. */
export function BigMoney({ children }: { children: string }) {
  const m = /^([+−]?\s?)\$\s?(.+)$/.exec(children);
  if (!m) return <>{children}</>;
  return (
    <>
      {m[1]}
      <span className="mr-[.18em] text-[.62em] font-medium opacity-75">$</span>
      {m[2]}
    </>
  );
}

function Part({ part: p, wide }: { part: HeroPart; wide: boolean }) {
  const inner = (
    <>
      <span className={cn("flex items-center gap-2 text-label", p.active ? "text-text-2" : "text-text-on-dark")}>
        <span aria-hidden className={cn("h-2.5 w-2.5 shrink-0 rounded-full", FILL[p.tone], p.active && p.tone === "light" && "bg-ink")} />
        {p.label}
      </span>
      <span className="tabular block text-body font-semibold whitespace-nowrap">{p.value}</span>
    </>
  );
  const cls = cn(
    "min-h-14 rounded-md px-3 py-2 text-left",
    wide ? "col-span-2 flex items-center justify-between gap-3 lg:col-span-1 lg:block" : "block",
    p.active ? "bg-paper text-ink" : "bg-ink-soft text-paper",
    (p.onClick || p.href) && !p.active && "transition-colors duration-150 hover:bg-ink-line active:bg-ink-line"
  );
  if (p.href)
    return (
      <Link href={p.href} className={cls}>
        {inner}
      </Link>
    );
  if (p.onClick)
    return (
      <button type="button" aria-pressed={!!p.active} onClick={p.onClick} className={cls}>
        {inner}
      </button>
    );
  return <div className={cls}>{inner}</div>;
}

interface HeroProps {
  label: ReactNode;
  value: string;
  sub?: ReactNode;
  parts?: HeroPart[];
  /** Nombre del grupo de casillas cuando filtran. */
  partsLabel?: string;
  children?: ReactNode;
  className?: string;
}

/**
 * El panel de cada pantalla (D-050): LA cifra que responde su pregunta, cómo se
 * reparte y, si las casillas filtran, el camino más corto a cada parte.
 */
export function Hero({ label, value, sub, parts = [], partsLabel, children, className }: HeroProps) {
  const visible = parts.filter((p) => p.amount > 0 || p.active);
  return (
    <section className={cn("rounded-lg bg-ink p-4 text-paper lg:p-6 print:hidden", className)}>
      <p className="text-body text-text-on-dark">{label}</p>
      <p className="tabular text-hero font-semibold tracking-[-.02em] whitespace-nowrap">
        <BigMoney>{value}</BigMoney>
      </p>
      {sub ? <p className="mt-1 text-meta text-text-on-dark">{sub}</p> : null}
      {visible.length > 1 ? <SplitBar parts={visible} className="mt-4" /> : null}
      {visible.length > 0 ? (
        <div
          role={partsLabel ? "group" : undefined}
          aria-label={partsLabel}
          className="mt-3 grid grid-cols-2 gap-2 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none"
        >
          {visible.map((p, i) => (
            <Part key={p.key} part={p} wide={visible.length % 2 === 1 && i === 0} />
          ))}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export interface DebtLine {
  label: string;
  href: string;
  total: number;
  late: number;
  value: string;
  lateText: ReactNode;
  tone: "in" | "out";
}

/** Inicio: lo que te deben y lo que debes, a la misma escala, con la parte vencida en rojo. */
export function DebtPanel({ lines }: { lines: DebtLine[] }) {
  const max = Math.max(...lines.map((l) => l.total), 1);
  return (
    <section aria-label="Cuentas" className="grid gap-1 rounded-lg bg-ink p-1.5 text-paper lg:grid-cols-2">
      {lines.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          className="focus-inset block rounded-md p-3 transition-colors duration-150 hover:bg-ink-soft active:bg-ink-soft lg:p-5"
        >
          <span className="flex items-center justify-between gap-2 text-body text-text-on-dark">
            {l.label}
            <ChevronRight aria-hidden className="h-5 w-5 shrink-0" />
          </span>
          <span className="tabular block text-hero font-semibold tracking-[-.02em] whitespace-nowrap">
            <BigMoney>{l.value}</BigMoney>
          </span>
          <span aria-hidden className="mt-3 block h-2 rounded-full bg-ink-line">
            <span className="flex h-full gap-0.5" style={{ width: `${(l.total / max) * 100}%` }}>
              {l.late > 0 ? <span className="block h-full min-w-1.5 rounded-full bg-chart-loss-dark" style={{ flexGrow: l.late, flexBasis: 0 }} /> : null}
              {l.total > l.late ? (
                <span className={cn("block h-full min-w-1.5 rounded-full", FILL[l.tone])} style={{ flexGrow: l.total - l.late, flexBasis: 0 }} />
              ) : null}
            </span>
          </span>
          <span className="mt-2 flex items-center gap-2 text-meta text-text-on-dark">
            {l.late > 0 ? <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full bg-chart-loss-dark" /> : null}
            {l.lateText}
          </span>
        </Link>
      ))}
    </section>
  );
}
