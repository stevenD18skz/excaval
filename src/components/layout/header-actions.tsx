"use client";

import { useEffect } from "react";
import { Bell, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { usePanel } from "@/components/features/anotar/panel-context";
import { useExcavalData } from "@/lib/excaval/data-context";
import { countUrgentes } from "@/lib/excaval/avisos";
import { useAvisos } from "@/lib/excaval/use-views";
import { initials } from "@/lib/excaval/format";

/** Campana de avisos con su contador (D-006 etapa A). El contador no la tiene. */
export function BellButton({ withLabel = false }: { withLabel?: boolean }) {
  const { open } = usePanel();
  const role = useExcavalData((d) => d.me.role);
  const count = countUrgentes(useAvisos());
  if (role === "accountant") return null;
  const label = count > 0 ? `Avisos: ${count} para atender` : "Avisos";
  return (
    <button
      type="button"
      onClick={() => open({ kind: "avisos" })}
      aria-label={withLabel ? undefined : label}
      className={cn(
        "relative flex h-12 min-w-12 items-center justify-center gap-2 rounded-md px-3 text-ink transition-colors duration-150 hover:bg-surface-strong active:bg-surface-strong",
        withLabel && "bg-paper shadow-card hover:bg-surface"
      )}
    >
      <Bell aria-hidden className="h-6 w-6" strokeWidth={1.9} />
      {withLabel ? <span className="text-body font-semibold">Avisos</span> : null}
      {count > 0 ? (
        <span
          aria-hidden={!withLabel}
          className={cn(
            "tabular flex h-6 min-w-6 items-center justify-center rounded-full bg-status-maintenance px-1.5 text-label leading-none font-semibold text-paper",
            withLabel ? "" : "absolute top-0.5 right-0.5 ring-2 ring-surface"
          )}
        >
          {count > 99 ? "99+" : count}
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
      aria-label={`${initials(name)}, tu cuenta`}
      className="group flex h-12 w-12 items-center justify-center"
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ink text-meta font-semibold text-paper transition-colors duration-150 group-hover:bg-ink-line">{initials(name)}</span>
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
        className="flex min-h-12 w-[300px] items-center gap-2 rounded-md bg-paper px-3 text-left text-meta text-text-2 shadow-card transition-colors duration-150 hover:bg-surface"
      >
        <Search aria-hidden className="h-5 w-5 shrink-0" />
        <span className="flex-1">Buscar</span>
        <kbd className="rounded-sm bg-surface px-1.5 text-label font-semibold text-text-2">Ctrl K</kbd>
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={() => open({ kind: "buscar" })}
      aria-label="Buscar"
      className="flex h-12 w-12 items-center justify-center rounded-md text-ink transition-colors duration-150 hover:bg-surface-strong active:bg-surface-strong"
    >
      <Search aria-hidden className="h-6 w-6" strokeWidth={1.9} />
    </button>
  );
}
