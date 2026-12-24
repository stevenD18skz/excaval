import type { Metadata } from "next";
import { Suspense } from "react";
import { PresupuestoView } from "./presupuesto-view";

export const metadata: Metadata = { title: "Cotizar" };

export default function PresupuestoPage() {
  return (
    <Suspense>
      <PresupuestoView />
    </Suspense>
  );
}
