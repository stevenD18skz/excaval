import Link from "@/components/shared/enlace";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { Brand } from "./brand";
import { BellButton, ProfileButton, SearchButton } from "./header-actions";

export interface BackLink {
  href: string;
  label: string;
}

/** Encabezado fijo del celular: dónde estoy, buscar, avisos y mi cuenta. */
export function MobileHeader({ title, subtitle, back, className }: { title: string; subtitle?: string; back?: BackLink; className?: string }) {
  return (
    <header className={cn("sticky top-0 z-20 flex min-h-[72px] items-center justify-between gap-2 bg-ink pr-3 pl-4 text-paper", className)}>
      {back ? (
        <Link
          href={back.href}
          aria-label={`Volver a ${back.label}`}
          className="-ml-3 flex h-12 w-12 shrink-0 items-center justify-center rounded-md text-paper transition-colors duration-150 hover:bg-ink-soft active:bg-ink-line"
        >
          <ArrowLeft aria-hidden className="h-6 w-6" strokeWidth={1.9} />
        </Link>
      ) : null}
      <div className="min-w-0 flex-1 py-2">
        <p className="flex items-baseline gap-2.5">
          <Brand size="sm" />
          {subtitle ? <span className="truncate text-label leading-none text-text-on-dark">{subtitle}</span> : null}
        </p>
        <h1 className="mt-1 text-title leading-none font-bold">{title}</h1>
      </div>
      <div className="flex shrink-0 items-center">
        <SearchButton />
        <BellButton />
        <ProfileButton />
      </div>
    </header>
  );
}
