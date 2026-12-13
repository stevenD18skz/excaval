import { HazardTape } from "./hazard-tape";
import { BellButton, ProfileButton, SearchButton } from "./header-actions";

interface MobileHeaderProps {
  title: string;
  meta: string;
}

/** Header negro fijo arriba: marca, campana y perfil; título de la pantalla debajo. */
export function MobileHeader({ title, meta }: MobileHeaderProps) {
  return (
    <header className="sticky top-0 z-20 bg-ink">
      <div className="flex items-center justify-between px-4 pt-3 pb-2">
        <span className="font-heading text-figure font-semibold tracking-[.14em] text-accent-500">EXCAVAL</span>
        <div className="flex items-center gap-2">
          <SearchButton />
          <BellButton />
          <ProfileButton />
        </div>
      </div>
      <div className="flex items-end justify-between gap-3 px-4 pb-3">
        <h1 className="font-heading text-title font-bold text-paper">{title}</h1>
        <span className="pb-0.5 text-right text-meta font-medium text-text-on-dark">{meta}</span>
      </div>
      <HazardTape />
    </header>
  );
}
