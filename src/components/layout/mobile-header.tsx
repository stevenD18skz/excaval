import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { BellButton, ProfileButton, SearchButton } from "./header-actions";

export interface BackLink {
  href: string;
  label: string;
}

/** Encabezado fijo del celular: dónde estoy, buscar, avisos y mi cuenta. */
export function MobileHeader({ title, subtitle, back, className }: { title: string; subtitle?: string; back?: BackLink; className?: string }) {
  return (
    <header className={cn("header-line sticky top-0 z-20 flex min-h-16 items-center justify-between gap-2 bg-surface pr-2 pl-4", className)}>
      {back ? (
        <Link
          href={back.href}
          aria-label={`Volver a ${back.label}`}
          className="-ml-3 flex h-12 w-12 shrink-0 items-center justify-center rounded-md text-ink transition-colors duration-150 hover:bg-surface-strong active:bg-surface-strong"
        >
          <ArrowLeft aria-hidden className="h-6 w-6" strokeWidth={1.9} />
        </Link>
      ) : null}
      <div className="min-w-0 flex-1 py-2">
        <h1 className="text-title font-bold tracking-[-.02em] text-ink">{title}</h1>
        {subtitle ? <p className="text-label text-text-3">{subtitle}</p> : null}
      </div>
      <div className="flex shrink-0 items-center">
        <SearchButton />
        <BellButton />
        <ProfileButton />
      </div>
    </header>
  );
}
