import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface SignRow {
  label: ReactNode;
  value: ReactNode;
  sub?: ReactNode;
  href?: string;
}

interface SignProps extends SignRow {
  /** Cifras de apoyo: debajo en el celular, al lado en escritorio. */
  rows?: SignRow[];
  children?: ReactNode;
}

function Wrap({ href, className, children }: { href?: string; className: string; children: ReactNode }) {
  return href ? (
    <Link href={href} className={cn("focus-inset rounded-md transition-colors duration-150 hover:bg-accent-300 active:bg-accent-300", className)}>
      {children}
    </Link>
  ) : (
    <div className={className}>{children}</div>
  );
}

/**
 * El letrero: la firma de EXCAVAL (D-043). Amarillo de obra con marco negro y
 * LA cifra que responde la pregunta de esa pantalla. Uno por pantalla.
 */
export function Sign({ label, value, sub, href, rows = [], children }: SignProps) {
  return (
    <div className="bg-accent-500 px-3 pb-3 lg:px-6 lg:pb-5">
      <div className="rounded-lg border-[3px] border-ink p-1.5 text-ink lg:flex lg:items-stretch">
        <Wrap href={href} className="flex items-center gap-2 px-2.5 py-2 lg:flex-[1.4]">
          <span className="min-w-0 flex-1">
            <span className="block text-body font-semibold">{label}</span>
            <span className="tabular block text-hero font-extrabold tracking-[-.02em] whitespace-nowrap">{value}</span>
            {sub ? <span className="mt-0.5 block text-meta font-semibold">{sub}</span> : null}
          </span>
          {href ? <ChevronRight aria-hidden className="h-6 w-6 shrink-0" strokeWidth={2.4} /> : null}
        </Wrap>
        {rows.map((r, i) => (
          <div key={i} className="mx-2.5 border-t-2 border-ink pt-1 lg:mx-0 lg:flex lg:flex-1 lg:border-t-0 lg:border-l-2 lg:pt-0 lg:pl-1.5">
            <Wrap href={r.href} className="-mx-2.5 flex items-center gap-2 px-2.5 py-2 lg:mx-0 lg:flex-1">
              <span className="flex min-w-0 flex-1 items-center justify-between gap-3 lg:block">
                <span className="min-w-0">
                  <span className="block text-body font-semibold">{r.label}</span>
                  {r.sub ? <span className="block text-meta font-semibold lg:hidden">{r.sub}</span> : null}
                </span>
                <span className="tabular block text-figure font-extrabold whitespace-nowrap">{r.value}</span>
                {r.sub ? <span className="hidden text-meta font-semibold lg:block">{r.sub}</span> : null}
              </span>
              {r.href ? <ChevronRight aria-hidden className="h-6 w-6 shrink-0" strokeWidth={2.4} /> : null}
            </Wrap>
          </div>
        ))}
        {children}
      </div>
    </div>
  );
}
