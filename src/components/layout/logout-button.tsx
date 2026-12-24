"use client";

import { useFormStatus } from "react-dom";
import { LogOut } from "lucide-react";
import { logout } from "@/lib/auth/actions";
import { disablePushOnLogout } from "@/lib/excaval/push";

function Boton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="flex min-h-14 w-full items-center justify-center gap-2 rounded-md bg-paper px-4 text-body font-semibold shadow-card transition-colors duration-150 text-ink hover:bg-surface disabled:opacity-50"
    >
      <LogOut className="h-5 w-5" strokeWidth={1.8} aria-hidden />
      {pending ? "Saliendo…" : "Cerrar sesión"}
    </button>
  );
}

async function salir() {
  // Con la sesión todavía abierta: después ya no se puede quitar la suscripción.
  await disablePushOnLogout().catch(() => null);
  await logout();
}

export function LogoutButton({ className }: { className?: string }) {
  return (
    <form action={salir} className={className}>
      <Boton />
    </form>
  );
}
