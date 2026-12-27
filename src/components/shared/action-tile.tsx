import type { ReactNode } from "react";
import Link from "@/components/shared/enlace";
import { ExcavalIcon, type IconName } from "@/components/icons/excaval-icon";
import { cn } from "@/lib/utils";

/** Una opción grande con su icono propio: se elige por el dibujo, se confirma con la palabra (D-053). */
export function ActionTile({
  icon,
  title,
  sub,
  badge,
  wide = false,
  href,
  onClick,
}: {
  icon: IconName;
  title: string;
  sub?: ReactNode;
  /** Cuántos hay, si importa antes de tocar. */
  badge?: ReactNode;
  /** Ocupa el renglón completo: la opción que más se usa. */
  wide?: boolean;
  href?: string;
  onClick?: () => void;
}) {
  const cls = cn(
    "flex h-full w-full rounded-lg bg-paper p-4 text-left shadow-card transition-shadow duration-150 hover:ring-2 hover:ring-ink active:bg-surface",
    wide ? "items-center gap-4" : "flex-col gap-3"
  );
  const inner = (
    <>
      <span className="flex items-start justify-between gap-2">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md bg-ink text-paper">
          <ExcavalIcon name={icon} className="h-8 w-8" />
        </span>
        {badge && !wide ? <span className="tabular font-heading text-figure leading-none font-bold text-ink">{badge}</span> : null}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-body leading-snug font-bold text-ink">{title}</span>
        {sub ? <span className="mt-0.5 block text-meta leading-snug text-text-2">{sub}</span> : null}
      </span>
    </>
  );
  return (
    <li className={wide ? "col-span-2 lg:col-span-1" : undefined}>
      {href ? (
        <Link href={href} className={cls}>
          {inner}
        </Link>
      ) : (
        <button type="button" onClick={onClick} className={cls}>
          {inner}
        </button>
      )}
    </li>
  );
}

export function ActionTiles({ label, children }: { label: string; children: ReactNode }) {
  return (
    <ul aria-label={label} className="grid grid-cols-2 gap-2.5 lg:grid-cols-3">
      {children}
    </ul>
  );
}
