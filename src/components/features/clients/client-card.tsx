import Link from "@/components/shared/enlace";
import { AlertTriangle } from "lucide-react";
import { InitialsTile } from "@/components/shared/item-card";
import { ProgressBar } from "@/components/shared/progress-bar";
import { StatusBadge } from "@/components/shared/status-badge";
import { formatMoney, paidPercent } from "@/lib/excaval/money";
import type { ClientBalance } from "@/lib/excaval/use-views";
import { cn, plural } from "@/lib/utils";

/** Un cliente en la lista: quién es, cómo ubicarlo, cuánto se le ha trabajado y si debe. */
export function ClientCard({ balance: { client, debe, vencido, facturado, servicios }, href, selected = false }: { balance: ClientBalance; href: string; selected?: boolean }) {
  return (
    <li>
      <Link
        href={href}
        scroll={false}
        aria-current={selected ? "true" : undefined}
        className={cn(
          "flex h-full flex-col gap-3 rounded-lg p-4 transition-colors duration-150",
          selected ? "bg-paper shadow-card lg:bg-accent-100 lg:ring-2 lg:ring-ink" : "bg-paper shadow-card hover:ring-1 hover:ring-ink active:bg-surface"
        )}
      >
        <span className="flex items-center gap-3">
          <InitialsTile name={client.name} />
          <span className="min-w-0 flex-1">
            <span className="block text-body leading-snug font-semibold text-ink">{client.name}</span>
            <span className="block text-meta text-text-3">{[client.contact, client.phone.replaceAll(" ", "\u00a0")].filter(Boolean).join(" · ") || "Sin contacto anotado"}</span>
          </span>
        </span>
        {debe > 0 && facturado > 0 ? (
          <span className="mt-auto block">
            <span className="tabular mb-1 flex justify-between gap-3 text-label text-text-2">
              <span>Ha pagado {formatMoney(facturado - debe)}</span>
              <span>{paidPercent(facturado - debe, facturado)}%</span>
            </span>
            <ProgressBar pct={((facturado - debe) / facturado) * 100} />
          </span>
        ) : null}
        <span className={cn("flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-t border-divider pt-3", debe > 0 || "mt-auto")}>
          <StatusBadge tone={vencido > 0 ? "maintenance" : debe > 0 ? "available" : "working"} icon={vencido > 0 ? AlertTriangle : undefined}>
            {debe > 0 ? `Debe ${formatMoney(debe)}${vencido > 0 ? ", con mora" : ""}` : "Al día"}
          </StatusBadge>
          <span className="tabular text-meta text-text-2">{servicios > 0 ? `${plural(servicios, "servicio", "servicios")} · ${formatMoney(facturado)}` : "Sin facturas"}</span>
        </span>
      </Link>
    </li>
  );
}
