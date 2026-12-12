import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { HazardTape } from "@/components/layout/hazard-tape";
import { SectionLabel } from "@/components/shared/section-label";
import { LoginForm } from "@/components/features/auth/login-form";

export const metadata: Metadata = {
  title: "Acceso · EXCAVAL",
  description: "Ingreso al panel de administración de Excaval.",
  robots: { index: false, follow: false },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  return (
    <div className="flex flex-1 flex-col">
      <header className="bg-ink">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 lg:px-8">
          <Link
            href="/"
            className="flex min-h-12 items-center gap-2.5 font-heading text-[22px] font-semibold tracking-[.14em] text-accent-500"
          >
            EXCAVAL
          </Link>
          <Link
            href="/"
            className="flex min-h-12 items-center gap-1.5 text-meta font-semibold text-text-on-dark hover:text-accent-500"
          >
            <ArrowLeft aria-hidden className="h-4 w-4" strokeWidth={1.8} />
            Volver al inicio
          </Link>
        </div>
      </header>
      <HazardTape />

      <main className="flex flex-1 items-center justify-center px-4 py-12 lg:py-20">
        <div className="flex w-full max-w-[400px] flex-col">
          <SectionLabel as="p">Panel interno</SectionLabel>
          <h1 className="mt-3 font-heading text-title font-bold text-ink">
            Entrar a la administración
          </h1>
          <p className="mt-2.5 mb-7 text-body text-text-2">
            Dinero, papeles y máquinas de Excaval. Solo para la gerencia.
          </p>

          <LoginForm next={next ?? "/dashboard"} />
        </div>
      </main>

      <footer className="border-t border-ink-line bg-ink">
        <HazardTape />
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 lg:px-8">
          <span className="font-heading text-section font-semibold tracking-[.14em] text-accent-500">
            EXCAVAL
          </span>
          <span className="text-label text-text-on-dark">
            Rionegro · Antioquia
          </span>
        </div>
      </footer>
    </div>
  );
}
