import Link from "next/link";
import { ChevronRight, MapPin } from "lucide-react";
import { Plate } from "@/components/shared/plate";
import type { Machine } from "@/lib/excaval/types";
import { DocBadge, IncidentBadge } from "./machine-extras";

/** Una máquina en la lista: placa, nombre, dónde está y si tiene algo pendiente. */
export function MachineCard({ machine: m, href }: { machine: Machine; href: string }) {
  return (
    <li>
      <Link
        href={href}
        className="flex h-full items-start gap-3 rounded-lg bg-paper p-4 shadow-card transition-colors duration-150 hover:bg-surface active:bg-surface-strong"
      >
        <Plate size="lg">{m.code}</Plate>
        <span className="min-w-0 flex-1">
          <span className="block text-body leading-snug font-semibold text-ink">{m.name}</span>
          <span className="mt-1 flex items-start gap-1.5 text-meta text-text-3">
            <MapPin aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="line-clamp-2">{m.location}</span>
          </span>
          <span className="mt-2 flex flex-wrap gap-1.5 empty:hidden">
            <IncidentBadge code={m.code} />
            <DocBadge code={m.code} />
          </span>
        </span>
        <ChevronRight aria-hidden className="-mr-1.5 h-5 w-5 shrink-0 self-center text-text-3" />
      </Link>
    </li>
  );
}
