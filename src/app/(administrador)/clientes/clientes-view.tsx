"use client";

import { PageShell } from "@/components/layout/page-shell";
import { Sign } from "@/components/layout/sign";
import { ClientDetailOverlay } from "@/components/features/clients/client-detail-overlay";
import { ClientList } from "@/components/features/clients/client-list";
import { formatMoney } from "@/lib/excaval/money";
import { useUrlParams } from "@/lib/excaval/use-url-params";
import { useClientBalances } from "@/lib/excaval/use-views";
import { plural } from "@/lib/utils";

/** Clientes: cuánto deben entre todos y la lista. La ficha se abre al tocar la fila. */
export function ClientesView() {
  const { params, href, set } = useUrlParams("/clientes");
  const balances = useClientBalances();
  const total = balances.reduce((acc, r) => acc + r.debe, 0);
  const deudores = balances.filter((r) => r.debe > 0).length;

  return (
    <PageShell
      title="Clientes"
      back={{ href: "/cobros", label: "Cobros" }}
      sign={
        <Sign
          label="Te deben"
          value={formatMoney(total)}
          sub={deudores ? `${plural(deudores, "cliente debe", "clientes deben")}, de ${balances.length}` : "Todos los clientes están al día"}
        />
      }
    >
      <ClientList hrefFor={(cliente) => href({ cliente })} initialQuery={params.get("q") ?? ""} onQueryChange={(q) => set({ q: q.trim() ? q : null })} />
      <ClientDetailOverlay clientId={params.get("cliente")} onClose={() => set({ cliente: null })} />
    </PageShell>
  );
}
