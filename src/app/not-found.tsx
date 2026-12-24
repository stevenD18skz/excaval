import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Página no encontrada · EXCAVAL" };

/** Enlace viejo o mal escrito: se dice en palabras y se ofrece por dónde seguir. */
export default function NotFound() {
  return (
    <main className="flex min-h-full flex-1 items-center justify-center bg-accent-500 p-4">
      <div className="flex w-full max-w-md flex-col gap-3 rounded-lg border-[3px] border-ink p-5 text-ink">
        <h1 className="text-title font-extrabold">Esta página no existe</h1>
        <p className="text-body font-semibold">El enlace está mal escrito o ya cambió.</p>
        <Button render={<Link href="/dashboard" />} nativeButton={false} size="lg" className="mt-2">
          Ir a la administración
        </Button>
        <Link href="/" className="flex min-h-12 items-center justify-center text-body font-semibold underline underline-offset-4">
          Ir a la página de EXCAVAL
        </Link>
      </div>
    </main>
  );
}
