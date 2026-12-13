import type { Metadata } from "next";
import { Suspense } from "react";
import { ResumenView } from "./resumen-view";

export const metadata: Metadata = { title: "Resumen del mes" };

export default function ResumenPage() {
  return (
    <Suspense>
      <ResumenView />
    </Suspense>
  );
}
