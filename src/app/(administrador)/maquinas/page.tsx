import type { Metadata } from "next";
import { Suspense } from "react";
import { MaquinasView } from "./maquinas-view";

export const metadata: Metadata = { title: "Máquinas" };

export default function MaquinasPage() {
  return (
    <Suspense>
      <MaquinasView />
    </Suspense>
  );
}
