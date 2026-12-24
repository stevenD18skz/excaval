import type { Metadata } from "next";
import Link from "next/link";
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
    <main className="flex flex-1 flex-col bg-accent-500 lg:items-center lg:justify-center lg:py-12">
      <div className="px-5 pt-10 pb-6 lg:w-full lg:max-w-[460px] lg:px-0 lg:pt-0">
        <p className="w-fit rounded-md border-[3px] border-ink px-3 pt-1.5 pb-1 text-title font-black text-ink">EXCAVAL</p>
      </div>
      <div className="flex flex-1 flex-col rounded-t-2xl bg-paper px-5 pt-7 pb-8 lg:w-full lg:max-w-[460px] lg:flex-none lg:rounded-2xl lg:p-8">
        <h1 className="mb-6 text-title font-extrabold text-ink">Entra a tu cuenta</h1>

        {aviso === "sin-acceso" ? (
          <div role="alert" className="mb-6 rounded-lg bg-status-available-bg p-4">
            <p className="text-body font-bold text-ink">Tu usuario todavía no tiene acceso.</p>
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
