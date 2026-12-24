"use client";

import { useState } from "react";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChipFilter } from "@/components/shared/chip-filter";
import { EmptyState } from "@/components/shared/empty-state";
import { SearchField } from "@/components/shared/search-field";
import { usePanel } from "@/components/features/anotar/panel-context";
import { matches } from "@/lib/excaval/format";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { useClientBalances } from "@/lib/excaval/use-views";
import { ClientCard } from "./client-card";

/** Buscador y lista de clientes: primero quien debe, de mayor a menor. */
export function ClientList({
  hrefFor,
  initialQuery = "",
  onQueryChange,
  selectedId,
  stacked = false,
}: {
  hrefFor: (clientId: string) => string;
  initialQuery?: string;
  /** Guarda la búsqueda en la dirección, para que "Atrás" la conserve. */
  onQueryChange?: (query: string) => void;
  /** El cliente que se ve al lado, en escritorio. */
  selectedId?: string;
  /** Una sola columna, al lado de la ficha. */
  stacked?: boolean;
}) {
  const [estado, setEstado] = useState("todos");
  const [q, setQuery] = useState(initialQuery);
  const setQ = (value: string) => {
    setQuery(value);
    onQueryChange?.(value);
  };
  const { canWrite } = useExcavalActions();
  const { open } = usePanel();
  const balances = useClientBalances();
  const nuevo = () => open({ kind: "cliente" });

  if (balances.length === 0) {
    return (
      <EmptyState
        title="Todavía no hay clientes"
        text="Cuando agregues el primero, aquí verás cuánto te debe."
        action={canWrite ? { label: "Agregar cliente", onClick: nuevo } : undefined}
      />
    );
  }

  const deben = balances.filter((r) => r.debe > 0).length;
  const found = balances
    .filter(({ client: c }) => matches(q, c.name, c.contact, c.phone))
    .filter((r) => estado === "todos" || (estado === "deben" ? r.debe > 0 : r.debe <= 0));

  return (
    <div className="flex flex-col gap-4">
      <SearchField label="Buscar cliente, contacto o teléfono" value={q} onChange={setQ} />
      <ChipFilter
        label="Mostrar clientes"
        value={estado}
        onChange={setEstado}
        options={[
          { value: "todos", label: "Todos", count: balances.length },
          { value: "deben", label: "Deben", count: deben },
          { value: "al-dia", label: "Al día", count: balances.length - deben },
        ]}
      />
      {found.length === 0 ? (
        <EmptyState
          title={q.trim() ? `Ningún cliente coincide con "${q.trim()}"` : "Ningún cliente así ahora"}
          text={q.trim() ? "Prueba con otra parte del nombre o con el teléfono." : "Quita el filtro para verlos todos."}
          action={{
            label: "Ver todos",
            onClick: () => {
              setQ("");
              setEstado("todos");
            },
          }}
        />
      ) : (
        <ul className={stacked ? "cards lg:grid-cols-1" : "cards"}>
          {found.map((r) => (
            <ClientCard key={r.client.id} balance={r} href={hrefFor(r.client.id)} selected={r.client.id === selectedId} />
          ))}
        </ul>
      )}
      {canWrite ? (
        <Button type="button" variant="outline" className="w-full sm:w-fit" onClick={nuevo}>
          <UserPlus aria-hidden /> Nuevo cliente
        </Button>
      ) : null}
    </div>
  );
}
