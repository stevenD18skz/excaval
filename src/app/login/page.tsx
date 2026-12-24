import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "@/components/layout/brand";
import { LoginForm } from "@/components/features/auth/login-form";
import { Button } from "@/components/ui/button";
import { logout } from "@/lib/auth/actions";

export const metadata: Metadata = {
  title: "Entrar · EXCAVAL",
  description: "Ingreso al panel de administración de Excaval.",
  robots: { index: false, follow: false },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; aviso?: string }>;
}) {
  const { next, aviso } = await searchParams;

  return (
    <main className="flex flex-1 flex-col items-center bg-surface px-4 pt-12 pb-8 lg:justify-center lg:py-12">
      <p className="w-full max-w-[440px] pb-6">
        <Brand size="lg" />
      </p>
      <div className="flex w-full max-w-[440px] flex-col rounded-2xl bg-paper p-6 shadow-card lg:p-8">
        <h1 className="mb-6 text-title font-bold tracking-[-.02em] text-ink">Entra a tu cuenta</h1>

        {aviso === "sin-acceso" ? (
          <div role="alert" className="mb-6 rounded-lg bg-status-available-bg p-4">
            <p className="text-body font-semibold text-ink">Tu usuario todavía no tiene acceso.</p>
            <p className="mt-1 text-body text-text-2">Pídele a un socio que te dé acceso a la empresa, o entra con otro correo.</p>
            <form action={logout} className="mt-3">
              <Button type="submit" variant="outline">
                Salir de este usuario
              </Button>
            </form>
          </div>
        ) : null}

        <LoginForm next={next ?? "/dashboard"} />

        <p className="mt-8 border-t border-divider pt-4 text-meta text-text-2">
          ¿Buscas alquilar una máquina?{" "}
          <Link href="/" className="inline-flex min-h-12 items-center font-semibold text-ink underline underline-offset-4">
            Ir a la página de EXCAVAL
          </Link>
        </p>
      </div>
    </main>
  );
}
