import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { BellButton, ProfileButton, SearchButton } from "./header-actions";

export interface BackLink {
  href: string;
  label: string;
}

/** Encabezado fijo del celular: dónde estoy, buscar, avisos y mi cuenta. */
export function MobileHeader({ title, back, className }: { title: string; back?: BackLink; className?: string }) {
  return (
    <header className={cn("sticky top-0 z-20 flex min-h-16 items-center justify-between gap-2 bg-accent-500 pr-2 pl-4", className)}>
      {back ? (
        <Link
          href={back.href}
          aria-label={`Volver a ${back.label}`}
          className="-ml-3 flex h-12 w-12 shrink-0 items-center justify-center rounded-md text-ink transition-colors duration-150 hover:bg-accent-300 active:bg-accent-300"
        >
          <ArrowLeft aria-hidden className="h-6 w-6" strokeWidth={2.2} />
        </Link>
      ) : null}
      <h1 className="min-w-0 flex-1 text-title font-extrabold tracking-[-.01em] text-ink">{title}</h1>
      <div className="flex shrink-0 items-center gap-1">
        <SearchButton />
        <BellButton />
        <ProfileButton />
      </div>
    </header>
  );
}
