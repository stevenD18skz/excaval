import Link from "next/link";
import { cn } from "@/lib/utils";
import type { Client } from "@/lib/excaval/types";
import { initials } from "@/lib/excaval/format";
import { formatMoneyShort } from "@/lib/excaval/money";
import { StatusBadge } from "@/components/shared/status-badge";

interface ClientRowProps {
  client: Client;
  servicesCount: number;
  facturado: number;
  porCobrar: number;
  href: string;
  active: boolean;
}

/** Fila de cliente del maestro/detalle de escritorio — el borde siempre está
 * presente (transparente si no está seleccionada) para que no salte el layout. */
export function ClientRow({
  client,
  servicesCount,
  facturado,
  porCobrar,
  href,
  active,
}: ClientRowProps) {
  const debe = porCobrar > 0;

  return (
    <Link
      href={href}
      className={cn(
        "flex min-h-16 items-center gap-3 border-2 p-3",
        active ? "border-ink bg-accent-100" : "border-divider bg-paper hover:bg-surface"
      )}
      aria-current={active ? "true" : undefined}
    >
      <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center bg-ink text-body font-semibold text-accent-500">
        {initials(client.name)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-body font-semibold text-ink">
          {client.name}
        </span>
        <span className="tabular block truncate text-meta text-text-3">
          {servicesCount} servicios · {formatMoneyShort(facturado)}
        </span>
      </span>
      <StatusBadge tone={debe ? "available" : "working"} className="shrink-0">
        {debe ? "Debe" : "Al día"}
      </StatusBadge>
    </Link>
  );
}
