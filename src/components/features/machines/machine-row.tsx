import { ListRow } from "@/components/shared/list";
import { Plate } from "@/components/shared/plate";
import type { Machine } from "@/lib/excaval/types";
import { DocBadge, IncidentBadge } from "./machine-extras";

/** Una máquina en la lista: placa grande como ancla, nombre, dónde está y si tiene algo pendiente. */
export function MachineRow({ machine: m, href }: { machine: Machine; href: string }) {
  return (
    <ListRow
      href={href}
      leading={<Plate size="lg">{m.code}</Plate>}
      title={m.name}
      sub={m.status === "WORKING" ? `${m.location} · ${m.client}` : `${m.location} · ${m.since}`}
      note={
        <span className="flex flex-wrap gap-1.5 empty:hidden">
          <IncidentBadge code={m.code} />
          <DocBadge code={m.code} />
        </span>
      }
    />
  );
}
