import type { Metadata } from "next";
import { Suspense } from "react";
import { CobrosView } from "./cobros-view";

export const metadata: Metadata = { title: "Cobros" };

export default function CobrosPage() {
  return (
    <Suspense>
      <CobrosView />
    </Suspense>
  );
}
