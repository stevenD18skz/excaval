import { Suspense } from "react";
import { PagosView } from "./pagos-view";

export default function PagosPage() {
  return (
    <Suspense>
      <PagosView />
    </Suspense>
  );
}
