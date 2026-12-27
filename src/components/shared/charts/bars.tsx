import type { ReactNode } from "react";
import Link from "@/components/shared/enlace";
import { cn } from "@/lib/utils";

const FILL = { in: "bg-chart-in ring-[1.5px] ring-ink ring-inset", out: "bg-chart-out", loss: "bg-chart-loss" } as const;

export interface RankItem {
  key: string;
  label: ReactNode;
  value: ReactNode;
  amount: number;
  note?: ReactNode;
  icon?: ReactNode;
  href?: string;
}

/** De mayor a menor, a la misma escala. Un solo color: el largo ya dice cuánto. */
export function RankBars({ items, tone }: { items: RankItem[]; tone: keyof typeof FILL }) {
  const max = Math.max(...items.map((i) => i.amount), 1);
  return (
    <ul className="-mx-2 flex flex-col">
      {items.map((i) => {
        const inner = (
          <>
            {i.icon}
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate text-meta font-medium text-ink">{i.label}</span>
                <span className="tabular shrink-0 font-heading text-section leading-tight font-bold text-ink">{i.value}</span>
              </span>
              <span className="mt-1.5 flex items-center gap-3">
                <span aria-hidden className="block h-3 flex-1">
                  <span className={cn("block h-full min-w-1", FILL[tone])} style={{ width: `${(i.amount / max) * 100}%` }} />
                </span>
                {i.note ? <span className="tabular w-10 shrink-0 text-right text-label text-text-3">{i.note}</span> : null}
              </span>
            </span>
          </>
        );
        const cls = "flex min-h-14 items-center gap-3 rounded-md px-2 py-2";
        return (
          <li key={i.key}>
            {i.href ? (
              <Link href={i.href} className={cn(cls, "transition-colors duration-150 hover:bg-surface active:bg-surface-strong")}>
                {inner}
              </Link>
            ) : (
              <div className={cls}>{inner}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Dos cifras del mismo periodo a la misma escala: se ve cuál fue mayor sin restar. */
export function PairBars({ items }: { items: { label: string; amount: number; value: string; tone: keyof typeof FILL }[] }) {
  const max = Math.max(...items.map((i) => i.amount), 1);
  return (
    <dl className="flex flex-col gap-3">
      {items.map((i) => (
        <div key={i.label} className="grid grid-cols-[1fr_auto] items-baseline gap-x-3">
          <dt className="text-meta text-text-2">{i.label}</dt>
          <dd className="tabular font-heading text-figure leading-tight font-bold text-ink">{i.value}</dd>
          <dd aria-hidden className="col-span-2 mt-1 h-3.5">
            <span className={cn("block h-full", FILL[i.tone], i.amount > 0 && "min-w-1")} style={{ width: `${(i.amount / max) * 100}%` }} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

export interface DivergingItem {
  key: string;
  href: string;
  leading: ReactNode;
  title: string;
  amount: number;
  value: string;
  left?: ReactNode;
  right?: ReactNode;
}

/** A la derecha de la línea, deja plata; a la izquierda, la pierde. El signo dice lo mismo sin depender del color. */
export function DivergingBars({ items }: { items: DivergingItem[] }) {
  const pos = Math.max(0, ...items.map((i) => i.amount));
  const neg = Math.max(0, ...items.map((i) => -i.amount));
  const span = pos + neg || 1;
  const zero = (neg / span) * 100;
  return (
    <ul className="-mx-4 -mb-4 divide-y divide-divider overflow-hidden rounded-b-lg lg:-mx-5 lg:-mb-5">
      {items.map((i) => {
        const w = (Math.abs(i.amount) / span) * 100;
        return (
          <li key={i.key}>
            <Link href={i.href} className="focus-inset block px-4 py-3.5 transition-colors duration-150 hover:bg-surface active:bg-surface-strong lg:px-5">
              <span className="flex items-center gap-3">
                {i.leading}
                <span className="line-clamp-2 min-w-0 flex-1 text-meta leading-snug font-medium text-ink">{i.title}</span>
                <span className={cn("tabular shrink-0 font-heading text-section font-bold", i.amount < 0 ? "text-status-maintenance-text" : "text-ink")}>{i.value}</span>
              </span>
              <span aria-hidden className="relative mt-2.5 block h-3.5">
                <span className="absolute -inset-y-1 w-px bg-text-4" style={{ left: `${zero}%` }} />
                {i.amount !== 0 ? (
                  <span
                    className={cn("absolute inset-y-0 min-w-1", i.amount > 0 ? "bg-chart-in ring-[1.5px] ring-ink ring-inset" : "bg-chart-loss")}
                    style={i.amount > 0 ? { left: `${zero}%`, width: `${w}%` } : { right: `${100 - zero}%`, width: `${w}%` }}
                  />
                ) : null}
              </span>
              {i.left ? (
                <span className="tabular mt-2 flex flex-wrap justify-between gap-x-3 text-label text-text-3">
                  <span>{i.left}</span>
                  {i.right ? <span>{i.right}</span> : null}
                </span>
              ) : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
