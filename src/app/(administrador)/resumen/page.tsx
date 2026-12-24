import type { Metadata } from "next";
import { Suspense } from "react";
import { ResumenView } from "./resumen-view";

export const metadata: Metadata = { title: "Resultados" };

export default function ResumenPage() {
  return (
    <Suspense>
      <ResumenView />
    </Suspense>
  );
}
