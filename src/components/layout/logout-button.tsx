"use client";

import { useFormStatus } from "react-dom";
import { LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { logout } from "@/lib/auth/actions";

function Boton({ variant }: { variant: "sidebar" | "icon" }) {
  const { pending } = useFormStatus();

  if (variant === "icon") {
    return (
      <button
        type="submit"
        disabled={pending}
        aria-label="Cerrar sesión"
        className="flex h-11 w-11 items-center justify-center border border-ink-line text-paper disabled:opacity-50"
      >
        <LogOut className="h-5 w-5" strokeWidth={1.6} />
      </button>
    );
  }

  return (
    <button
      type="submit"
      disabled={pending}
      className={cn(
        "flex items-center gap-1.5 px-[18px] pb-1 font-heading text-[10.5px] font-semibold tracking-[.06em] uppercase",
        "text-nav-inactive hover:text-accent-500 disabled:opacity-50"
      )}
    >
      <LogOut className="h-3 w-3" strokeWidth={1.8} />
      {pending ? "Saliendo…" : "Cerrar sesión"}
    </button>
  );
}

/** Cierra la sesión. `icon` para el header móvil, `sidebar` para el pie del menú. */
export function LogoutButton({
  variant = "sidebar",
  className,
}: {
  variant?: "sidebar" | "icon";
  className?: string;
}) {
  return (
    <form action={logout} className={className}>
      <Boton variant={variant} />
    </form>
  );
}
