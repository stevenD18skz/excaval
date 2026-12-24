import type { Metadata } from "next";
import { Suspense } from "react";
import { PagosView } from "./pagos-view";

export const metadata: Metadata = { title: "Pagos" };

export default function PagosPage() {
  return (
    <Suspense>
      <PagosView />
    </Suspense>
  );
}
