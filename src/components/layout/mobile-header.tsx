import { HazardTape } from "./hazard-tape";
import { LogoutButton } from "./logout-button";

interface MobileHeaderProps {
  title: string;
  meta: string;
}

/** Header negro fijo arriba, compartido por las 5 pantallas móviles. */
export function MobileHeader({ title, meta }: MobileHeaderProps) {
  return (
    <header className="sticky top-0 z-20 bg-ink">
      <div className="flex items-center justify-between px-4 pt-3 pb-2">
        <div className="flex items-center gap-2.5">
          <span className="font-heading text-[19px] font-semibold tracking-[.14em] text-accent-500">
            EXCAVAL
          </span>
          <span className="h-4 w-px bg-ink-line" />
          <span className="text-label font-semibold text-text-on-dark">Gerencia</span>
        </div>
        {/* La búsqueda vuelve cuando funcione de verdad (ROADMAP Fase 4). */}
        <LogoutButton variant="icon" />
      </div>
      <div className="flex items-end justify-between gap-3 px-4 pb-3">
        <h1 className="font-heading text-title font-bold text-paper">{title}</h1>
        <span className="pb-0.5 text-right text-meta font-medium text-text-on-dark">{meta}</span>
      </div>
      <HazardTape />
    </header>
  );
}
