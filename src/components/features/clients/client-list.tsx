"use client";

import { useState } from "react";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { ListGroup } from "@/components/shared/list";
import { SearchField } from "@/components/shared/search-field";
import { usePanel } from "@/components/features/anotar/panel-context";
import { matches } from "@/lib/excaval/format";
import { useExcavalActions } from "@/lib/excaval/use-excaval-actions";
import { useClientBalances } from "@/lib/excaval/use-views";
import { ClientRow } from "./client-row";

/** Buscador y lista de clientes: primero quien debe, de mayor a menor; luego los que están al día. */
export function ClientList({
  hrefFor,
  initialQuery = "",
  onQueryChange,
}: {
  hrefFor: (clientId: string) => string;
  initialQuery?: string;
  /** Guarda la búsqueda en la dirección, para que "Atrás" la conserve. */
  onQueryChange?: (query: string) => void;
}) {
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

  const found = balances.filter(({ client: c }) => matches(q, c.name, c.contact, c.phone));
  const grupos = [
    { title: "Te deben", rows: found.filter((r) => r.debe > 0) },
    { title: "Al día", rows: found.filter((r) => r.debe <= 0) },
  ].filter((g) => g.rows.length > 0);

  return (
    <>
      <SearchField label="Buscar cliente, contacto o teléfono" value={q} onChange={setQ} />
      {found.length === 0 ? (
        <EmptyState
          title={`Ningún cliente coincide con "${q.trim()}"`}
          text="Prueba con otra parte del nombre o con el teléfono."
          action={{ label: "Borrar búsqueda", onClick: () => setQ("") }}
        />
      ) : (
        <div className="flex flex-col gap-6 lg:grid lg:grid-cols-2 lg:items-start">
          {grupos.map((g) => (
            <ListGroup key={g.title} title={g.title} meta={String(g.rows.length)}>
              {g.rows.map((r) => (
                <ClientRow key={r.client.id} {...r} href={hrefFor(r.client.id)} />
              ))}
            </ListGroup>
          ))}
        </div>
      )}
      {canWrite ? (
        <Button type="button" variant="outline" className="w-full sm:w-fit" onClick={nuevo}>
          <UserPlus aria-hidden /> Nuevo cliente
        </Button>
      ) : null}
    </>
  );
}
