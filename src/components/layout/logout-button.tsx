"use client";

import { useFormStatus } from "react-dom";
import { LogOut } from "lucide-react";
import { MENU_CARD, MenuCardText } from "@/components/shared/menu-card";
import { logout } from "@/lib/auth/actions";
import { cn } from "@/lib/utils";
import { disablePushOnLogout } from "@/lib/excaval/push";

function Boton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={cn(MENU_CARD, "rounded-lg bg-paper shadow-card transition-colors duration-150 hover:bg-surface active:bg-surface-strong disabled:opacity-50")}
    >
      <MenuCardText danger icon={<LogOut strokeWidth={2} />} title={pending ? "Saliendo…" : "Cerrar sesión"} />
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
