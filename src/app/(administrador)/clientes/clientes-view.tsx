"use client";

import { PageShell } from "@/components/layout/page-shell";
import { Hero } from "@/components/layout/hero";
import { ClientDetailOverlay, ClientPanel } from "@/components/features/clients/client-detail";
import { ClientList } from "@/components/features/clients/client-list";
import { formatMoney } from "@/lib/excaval/money";
import { useIsDesktop } from "@/lib/use-is-desktop";
import { useUrlParams } from "@/lib/excaval/use-url-params";
import { useClientBalances } from "@/lib/excaval/use-views";
import { plural } from "@/lib/utils";

/** Clientes (D-052): la lista y, en escritorio, la ficha completa al lado. En el celular la ficha se abre al tocar. */
export function ClientesView() {
  const { params, href, set } = useUrlParams("/clientes");
  const isDesktop = useIsDesktop();
  const balances = useClientBalances();
  const total = balances.reduce((acc, r) => acc + r.debe, 0);
  const deudores = balances.filter((r) => r.debe > 0).length;
  const elegido = params.get("cliente");
  // En escritorio siempre hay una ficha abierta: la elegida o la de quien más debe.
  const visible = (balances.find((r) => r.client.id === elegido) ?? balances[0])?.client;

  return (
    <PageShell title="Clientes" back={{ href: "/cobros", label: "Cobros" }}>
      <Hero
        label="Te deben"
        value={formatMoney(total)}
        sub={deudores ? `${plural(deudores, "cliente debe", "clientes deben")}, de ${balances.length}` : "Todos los clientes están al día"}
        stats={[
          { label: "Facturado en total", value: formatMoney(balances.reduce((acc, r) => acc + r.facturado, 0)) },
          { label: "Al día", value: plural(balances.length - deudores, "cliente", "clientes") },
        ]}
      />
      <div className="lg:grid lg:grid-cols-[380px_minmax(0,1fr)] lg:items-start lg:gap-6">
        <ClientList
          stacked
          selectedId={isDesktop ? visible?.id : undefined}
          hrefFor={(cliente) => href({ cliente })}
          initialQuery={params.get("q") ?? ""}
          onQueryChange={(q) => set({ q: q.trim() ? q : null })}
        />
        {visible ? (
          <div className="hidden lg:block">
            <ClientPanel key={visible.id} client={visible} />
          </div>
        ) : null}
      </div>
      <ClientDetailOverlay clientId={isDesktop === false ? elegido : null} onClose={() => set({ cliente: null })} />
    </PageShell>
  );
}
