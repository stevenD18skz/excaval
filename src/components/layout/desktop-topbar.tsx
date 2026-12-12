interface DesktopTopbarProps {
  title: string;
}

/** Barra de título de escritorio. El buscador vuelve cuando funcione de verdad (ROADMAP Fase 4). */
export function DesktopTopbar({ title }: DesktopTopbarProps) {
  return (
    <div className="flex items-center justify-between border-b border-divider px-6 py-4">
      <h1 className="font-heading text-title font-bold text-ink">{title}</h1>
    </div>
  );
}
