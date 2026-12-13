import { Suspense } from "react";
import { CobrosView } from "./cobros-view";

export default function CobrosPage() {
  return (
    <Suspense>
      <CobrosView />
    </Suspense>
  );
}
