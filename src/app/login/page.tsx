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
            className="flex items-center gap-2.5 font-heading text-lg font-semibold tracking-[.14em] text-accent-500"
          >
            EXCAVAL
          </Link>
          <Link
            href="/"
            className="flex items-center gap-1.5 font-heading text-xs font-semibold tracking-[.08em] text-text-on-dark uppercase hover:text-accent-500"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.8} />
            Volver al inicio
          </Link>
        </div>
      </header>
      <HazardTape />

      <main className="flex flex-1 items-center justify-center px-4 py-12 lg:py-20">
        <div className="flex w-full max-w-[400px] flex-col">
          <SectionLabel>Panel interno</SectionLabel>
          <h1 className="mt-3 font-heading text-[30px] leading-[1.08] font-semibold text-ink">
            Entrar a la administración
          </h1>
          <p className="mt-2.5 mb-7 text-[14px] leading-[1.5] text-text-2">
            Dinero, papeles y máquinas de Excaval. Solo para la gerencia.
          </p>

          <LoginForm next={next ?? "/dashboard"} />
        </div>
      </main>

      <footer className="border-t border-ink-line bg-ink">
        <HazardTape />
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 lg:px-8">
          <span className="font-heading text-sm font-semibold tracking-[.1em] text-accent-500">
            EXCAVAL
          </span>
          <span className="text-[11.5px] text-text-4">
            Rionegro · Antioquia
          </span>
        </div>
      </footer>
    </div>
  );
}
