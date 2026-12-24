import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "@/components/layout/brand";
import { HazardTape } from "@/components/layout/hazard-tape";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Página no encontrada · EXCAVAL" };

/** Enlace viejo o mal escrito: se dice en palabras y se ofrece por dónde seguir. */
export default function NotFound() {
  return (
    <main className="flex min-h-full flex-1 items-center justify-center bg-surface p-4">
      <div className="w-full max-w-md overflow-hidden rounded-lg bg-paper text-ink shadow-card">
        <div className="bg-ink p-5 text-paper">
          <Brand size="sm" />
          <h1 className="mt-2 text-title font-bold">Esta página no existe</h1>
        </div>
        <HazardTape />
        <div className="flex flex-col gap-3 p-5">
        <p className="text-body text-text-2">El enlace está mal escrito o ya cambió.</p>
        <Button render={<Link href="/dashboard" />} nativeButton={false} size="lg" className="mt-2">
          Ir a la administración
        </Button>
        <Link href="/" className="flex min-h-12 items-center justify-center text-body font-semibold underline underline-offset-4">
          Ir a la página de EXCAVAL
        </Link>
        </div>
      </div>
    </main>
  );
}
