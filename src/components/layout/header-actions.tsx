"use client";

import { useEffect } from "react";
import { Bell, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { usePanel } from "@/components/features/anotar/panel-context";
import { useExcavalData } from "@/lib/excaval/data-context";
import { useAvisos } from "@/lib/excaval/use-views";
import { initials } from "@/lib/excaval/format";

/** Campana de avisos con su contador (D-006 etapa A). El contador no la tiene. */
export function BellButton({ tone = "dark", withLabel = false }: { tone?: "dark" | "light"; withLabel?: boolean }) {
  const { open } = usePanel();
  const role = useExcavalData((d) => d.me.role);
  const count = useAvisos().length;
  if (role === "accountant") return null;
  const label = count > 0 ? `Avisos: ${count} para atender` : "Avisos";
  return (
    <button
      type="button"
      onClick={() => open({ kind: "avisos" })}
      aria-label={withLabel ? undefined : label}
      className={cn(
        "relative flex h-12 min-w-12 items-center justify-center gap-2 border px-3",
        tone === "dark" ? "border-ink-dim text-paper" : "border-border-control text-ink hover:bg-surface"
      )}
    >
      <Bell aria-hidden className="h-5 w-5" strokeWidth={1.8} />
      {withLabel ? <span className="text-body font-semibold">Avisos</span> : null}
      {count > 0 ? (
        <span
          aria-hidden={!withLabel}
          className={cn(
            "flex h-6 min-w-6 items-center justify-center bg-status-maintenance px-1 text-label font-bold text-paper",
            withLabel ? "" : "absolute -top-1.5 -right-1.5"
          )}
        >
          {count > 9 ? "9+" : count}
        </span>
      ) : null}
    </button>
  );
}

/** Botón de perfil: iniciales del usuario; abre el menú con "Cerrar sesión". */
export function ProfileButton() {
  const { open } = usePanel();
  const name = useExcavalData((d) => d.me.name);
  return (
    <button
      type="button"
      onClick={() => open({ kind: "perfil" })}
      aria-label="Tu cuenta"
      className="flex h-12 w-12 items-center justify-center border border-ink-dim bg-ink-soft font-sans text-section font-bold text-accent-500"
    >
      {initials(name)}
    </button>
  );
}

/** Lupa del celular y campo de búsqueda de escritorio (Ctrl+K) (agy Fase 4 §5). */
export function SearchButton({ variant = "icon" }: { variant?: "icon" | "field" }) {
  const { open } = usePanel();
  useEffect(() => {
    if (variant !== "field") return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        open({ kind: "buscar" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [variant, open]);

  if (variant === "field") {
    return (
      <button
        type="button"
        onClick={() => open({ kind: "buscar" })}
        className="flex min-h-12 w-[280px] items-center gap-2 border border-border-control bg-surface px-3 text-left text-meta text-text-2 hover:bg-paper"
      >
        <Search aria-hidden className="h-5 w-5 shrink-0" />
        <span className="flex-1">Buscar cliente, máquina, factura…</span>
        <kbd className="border border-border-control px-1.5 text-label font-semibold text-text-2">Ctrl K</kbd>
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={() => open({ kind: "buscar" })}
      aria-label="Buscar"
      className="flex h-12 w-12 items-center justify-center border border-ink-dim text-paper"
    >
      <Search aria-hidden className="h-5 w-5" strokeWidth={1.8} />
    </button>
  );
}
