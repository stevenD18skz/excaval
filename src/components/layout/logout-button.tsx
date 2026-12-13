"use client";

import { useFormStatus } from "react-dom";
import { LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { logout } from "@/lib/auth/actions";

function Boton({ variant }: { variant: "sidebar" | "icon" | "panel" }) {
  const { pending } = useFormStatus();

  if (variant === "icon") {
    return (
      <button
        type="submit"
        disabled={pending}
        aria-label="Cerrar sesión"
        className="flex h-12 w-12 items-center justify-center border border-ink-dim text-paper disabled:opacity-50"
      >
        <LogOut className="h-5 w-5" strokeWidth={1.6} />
      </button>
    );
  }

  if (variant === "panel") {
    return (
      <button
        type="submit"
        disabled={pending}
        className="flex min-h-14 w-full items-center justify-center gap-2 px-4 text-body font-semibold text-paper hover:text-accent-500 disabled:opacity-50"
      >
        <LogOut className="h-5 w-5" strokeWidth={1.8} aria-hidden />
        {pending ? "Saliendo…" : "Cerrar sesión"}
      </button>
    );
  }

  return (
    <button
      type="submit"
      disabled={pending}
      className={cn(
        "flex min-h-12 w-full items-center gap-2 px-[18px] text-label font-semibold",
        "text-nav-inactive hover:text-accent-500 disabled:opacity-50"
      )}
    >
      <LogOut className="h-4 w-4" strokeWidth={1.8} aria-hidden />
      {pending ? "Saliendo…" : "Cerrar sesión"}
    </button>
  );
}

/** Cierra la sesión. `icon` para el header móvil, `sidebar` para el pie del menú. */
export function LogoutButton({
  variant = "sidebar",
  className,
}: {
  variant?: "sidebar" | "icon" | "panel";
  className?: string;
}) {
  return (
    <form action={logout} className={className}>
      <Boton variant={variant} />
    </form>
  );
}
