import type { ReactNode } from "react";
import Link from "@/components/shared/enlace";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** Papel de cada color sobre negro. Siempre va junto a su palabra. */
export type HeroTone = "in" | "out" | "loss" | "soon" | "rest" | "light" | "ok";

const FILL: Record<HeroTone, string> = {
  in: "bg-chart-in-dark",
  out: "bg-chart-out-dark",
  loss: "bg-chart-loss-dark",
  soon: "bg-chart-in-dark",
  rest: "bg-chart-rest-dark",
  ok: "bg-chart-ok-dark",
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
    <span aria-hidden className={cn("flex h-3 gap-[3px]", className)}>
      {visible.map((p) => (
        <span key={p.key} className={cn("block h-full min-w-1.5", FILL[p.tone])} style={{ flexGrow: p.amount, flexBasis: 0 }} />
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

function Part({ part: p, wide, compact }: { part: HeroPart; wide: boolean; compact: boolean }) {
  const inner = compact ? (
    <>
      <span className="flex items-center gap-2 text-figure leading-tight font-bold">
        <span aria-hidden className={cn("h-2.5 w-2.5 shrink-0", FILL[p.tone], p.active && "bg-ink")} />
        {p.value}
      </span>
      <span className={cn("block text-label", p.active ? "text-ink" : "text-text-on-dark")}>{p.label}</span>
    </>
  ) : (
    <>
      <span className={cn("flex items-center gap-2 text-label", p.active ? "text-ink" : "text-text-on-dark")}>
        <span aria-hidden className={cn("h-2.5 w-2.5 shrink-0", FILL[p.tone], p.active && (p.tone === "light" || p.tone === "in" || p.tone === "soon") && "bg-ink")} />
        {p.label}
      </span>
      <span className="tabular block text-section leading-tight font-bold whitespace-nowrap">{p.value}</span>
    </>
  );
  const cls = cn(
    "min-h-14 rounded-md py-2 text-left",
    compact ? "px-2.5" : "px-3",
    wide ? "col-span-2 flex items-center justify-between gap-3 lg:col-span-1 lg:block" : "block",
    p.active ? "bg-accent-500 text-ink" : "bg-ink-soft text-paper",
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

/** Un dato del mes al lado de la cifra: acompaña, no filtra. */
export interface HeroStat {
  label: string;
  value: ReactNode;
  note?: ReactNode;
  href?: string;
}

function Stat({ stat: s }: { stat: HeroStat }) {
  const cls = "flex min-h-14 min-w-0 flex-col rounded-md px-3 py-2 ring-1 ring-ink-line ring-inset";
  const inner = (
    <>
      <span className="flex items-center justify-between gap-1 text-label text-text-on-dark">
        {s.label}
        {s.href ? <ChevronRight aria-hidden className="h-4 w-4 shrink-0" /> : null}
      </span>
      <span className="tabular text-section leading-tight font-bold whitespace-nowrap text-paper">{s.value}</span>
      {s.note ? <span className="text-label text-text-on-dark">{s.note}</span> : null}
    </>
  );
  return s.href ? (
    <Link href={s.href} className={cn(cls, "transition-colors duration-150 hover:bg-ink-soft active:bg-ink-line")}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

interface HeroProps {
  label: ReactNode;
  value: string;
  sub?: ReactNode;
  parts?: HeroPart[];
  /** Datos del mes que acompañan la cifra. */
  stats?: HeroStat[];
  /** Nombre del grupo de casillas cuando filtran. */
  partsLabel?: string;
  /** En el celular solo se ve la barra: las casillas ya están como filtros debajo. */
  partsWide?: boolean;
  /** Tres conteos cortos en una sola fila, también en el celular. */
  compact?: boolean;
  children?: ReactNode;
  /** Una gráfica: debajo en el celular, a la derecha en escritorio. */
  aside?: ReactNode;
  /** Suelta dentro de una hoja, en vez de franja de lado a lado. */
  boxed?: boolean;
  className?: string;
}

/**
 * La franja de cada pantalla (D-051): LA cifra que responde su pregunta, cómo se
 * reparte y, si las casillas filtran, el camino más corto a cada parte.
 */
export function Hero({ label, value, sub, parts = [], stats = [], partsLabel, partsWide = false, compact = false, children, aside, boxed = false, className }: HeroProps) {
  const visible = parts.filter((p) => p.amount > 0 || p.active);
  const figure = (
    <div className="min-w-0">
      <p className="text-body text-text-on-dark">{label}</p>
      <p className="tabular text-hero leading-none font-bold whitespace-nowrap text-accent-500">
        <BigMoney>{value}</BigMoney>
      </p>
      {sub ? <p className="mt-1 text-meta text-text-on-dark">{sub}</p> : null}
    </div>
  );
  const split =
    visible.length > 0 || children ? (
      <div className="min-w-0">
        {visible.length > 1 ? <SplitBar parts={visible} className="mt-4 lg:mt-0" /> : null}
        {visible.length > 0 ? (
          <div
            role={partsLabel ? "group" : undefined}
            aria-label={partsLabel}
            className={cn("mt-2 grid gap-2 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none", compact ? "grid-cols-3" : "grid-cols-2", partsWide && "max-lg:hidden")}
          >
            {visible.map((p, i) => (
              <Part key={p.key} part={p} wide={!compact && visible.length % 2 === 1 && i === 0} compact={compact} />
            ))}
          </div>
        ) : null}
        {children}
      </div>
    ) : null;
  const extra =
    stats.length > 0 ? (
      <div className={cn("mt-2 grid grid-cols-2 gap-2", aside ? "mt-5 lg:mt-6 *:last:odd:col-span-2 3xl:grid-cols-3 3xl:*:last:odd:col-span-1" : "lg:mt-0 lg:flex lg:justify-end 3xl:*:min-w-52")}>
        {stats.map((s) => (
          <Stat key={s.label} stat={s} />
        ))}
      </div>
    ) : null;
  // En escritorio la cifra, su reparto y los datos del mes van en un renglón: usan el ancho y no empujan la lista.
  const body =
    boxed || aside ? (
      <div className="min-w-0">
        {figure}
        {split}
        {extra}
      </div>
    ) : (
      <div
        className={cn(
          "min-w-0 lg:grid lg:items-end lg:gap-x-12 lg:gap-y-4",
          "lg:grid-cols-[auto_1fr]",
          split && extra && "3xl:grid-cols-[auto_1fr_auto]"
        )}
      >
        {figure}
        {split && extra ? <div className="lg:order-last lg:col-span-2 3xl:order-none 3xl:col-span-1">{split}</div> : split}
        {extra}
      </div>
    );
  return (
    <section className={cn("on-ink print:hidden", boxed ? "rounded-lg bg-ink p-4 text-paper" : "band", className)}>
      {aside ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-10">
          {body}
          <div className="min-w-0">{aside}</div>
        </div>
      ) : (
        body
      )}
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
  /** Algo que no está en la cifra y hay que tener en cuenta. */
  extra?: ReactNode;
  tone: "in" | "out";
}

/** Inicio: lo que te deben y lo que debes, a la misma escala, con la parte vencida en rojo. */
export function DebtPanel({ lines }: { lines: DebtLine[] }) {
  const max = Math.max(...lines.map((l) => l.total), 1);
  return (
    <section aria-label="Cuentas" className="band print:hidden">
      <div className="grid divide-y divide-ink-line lg:grid-cols-2 lg:divide-x lg:divide-y-0">
      {lines.map((l, i) => (
        <Link
          key={l.href}
          href={l.href}
          className="focus-inset -mx-4 block px-4 py-3.5 transition-colors duration-150 first:pt-2 hover:bg-ink-soft active:bg-ink-soft lg:mx-0 lg:px-8 lg:py-2 lg:first:pl-0 lg:last:pr-0 lg:hover:bg-transparent"
        >
          <span className="flex items-center justify-between gap-2 text-body text-text-on-dark">
            {l.label}
            <ChevronRight aria-hidden className="h-5 w-5 shrink-0" />
          </span>
          <span className={cn("tabular block text-hero leading-none font-bold whitespace-nowrap", i === 0 && "text-accent-500")}>
            <BigMoney>{l.value}</BigMoney>
          </span>
          <span aria-hidden className="mt-2.5 block h-3 bg-ink-soft">
            <span className="flex h-full gap-[3px]" style={{ width: `${(l.total / max) * 100}%` }}>
              {l.late > 0 ? <span className="block h-full min-w-1.5 bg-chart-loss-dark" style={{ flexGrow: l.late, flexBasis: 0 }} /> : null}
              {l.total > l.late ? (
                <span className={cn("block h-full min-w-1.5", FILL[l.tone])} style={{ flexGrow: l.total - l.late, flexBasis: 0 }} />
              ) : null}
            </span>
          </span>
          <span className="mt-2 flex items-center gap-2 text-meta text-text-on-dark">
            {l.late > 0 ? <span aria-hidden className="h-2.5 w-2.5 shrink-0 bg-chart-loss-dark" /> : null}
            {l.lateText}
          </span>
          {l.extra ? <span className="tabular block text-meta text-text-on-dark">{l.extra}</span> : null}
        </Link>
      ))}
      </div>
    </section>
  );
}
