interface DesktopTopbarProps {
  title: string;
}

/** Barra de título de escritorio. El buscador vuelve cuando funcione de verdad (ROADMAP Fase 4). */
export function DesktopTopbar({ title }: DesktopTopbarProps) {
  return (
    <div className="flex items-center justify-between border-b border-divider px-[22px] py-3.5">
      <h3 className="font-heading text-[25px] font-semibold tracking-[.01em] text-ink">
        {title}
      </h3>
    </div>
  );
}
