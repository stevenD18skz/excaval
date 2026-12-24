import type { Metadata } from "next";
import { Suspense } from "react";
import { ClientesView } from "./clientes-view";

export const metadata: Metadata = { title: "Clientes" };

export default function ClientesPage() {
  return (
    <Suspense>
      <ClientesView />
    </Suspense>
  );
}
