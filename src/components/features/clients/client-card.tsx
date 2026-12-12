import Link from "next/link";
import { cn } from "@/lib/utils";
import type { Client } from "@/lib/excaval/types";
import { initials } from "@/lib/excaval/format";
import { formatMoney, formatMoneyShort } from "@/lib/excaval/money";
import { StatusBadge } from "@/components/shared/status-badge";

interface ClientCardProps {
  client: Client;
  servicesCount: number;
  facturado: number;
  porCobrar: number;
  href: string;
  className?: string;
}

/** Tarjeta de cliente móvil — tappable, abre la ficha. */
export function ClientCard({
  client,
  servicesCount,
  facturado,
  porCobrar,
  href,
  className,
}: ClientCardProps) {
  const debe = porCobrar > 0;

  return (
    <Link href={href} className={cn("flex flex-col gap-2.5 border border-divider p-4 active:bg-surface", className)}>
      <div className="flex items-center gap-3">
        <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center bg-ink text-body font-semibold text-accent-500">
          {initials(client.name)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-section font-semibold text-ink">{client.name}</span>
          <span className="block truncate text-meta text-text-3">
            {client.contact} · {client.phone}
          </span>
        </span>
      </div>
      <div className="flex items-center justify-between gap-2.5 border-t border-divider pt-2">
        <StatusBadge tone={debe ? "available" : "working"}>
          {debe ? `Debe ${formatMoney(porCobrar)}` : "Al día"}
        </StatusBadge>
        <span className="tabular text-right text-meta text-text-3">
          {servicesCount} servicios · {formatMoneyShort(facturado)}
        </span>
      </div>
    </Link>
  );
}
