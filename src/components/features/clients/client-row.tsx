import { InitialsTile } from "@/components/shared/item-card";
import { ListRow } from "@/components/shared/list";
import { formatMoney } from "@/lib/excaval/money";
import type { Client } from "@/lib/excaval/types";

/** Un cliente en la lista: quién es y cuánto debe. */
export function ClientRow({ client, debe, href }: { client: Client; debe: number; href: string }) {
  return (
    <ListRow
      href={href}
      leading={<InitialsTile name={client.name} />}
      title={client.name}
      sub={client.contact || client.phone || "Sin contacto anotado"}
      amount={debe > 0 ? formatMoney(debe) : undefined}
      className="items-center"
    />
  );
}
