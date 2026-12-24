import { Brand } from "./brand";
import { HazardTape } from "./hazard-tape";

/** Mientras llegan los datos: título, panel y tarjetas con la altura de lo real, sin saltos. */
export function ScreenSkeleton() {
  const block = "animate-pulse rounded-lg bg-surface-strong motion-reduce:animate-none";
  return (
    <main aria-busy="true" className="flex flex-1 flex-col">
      <div className="h-72 bg-ink px-4 pt-3 text-paper lg:px-8">
        <Brand size="sm" />
        <div role="status">
          <h1 className="mt-1 text-title leading-none font-bold">Cargando…</h1>
        </div>
      </div>
      <HazardTape />
      <div className="flex flex-col gap-6 px-4 pt-6 lg:px-8">
        <div className={`${block} h-36`} />
        <div className={`${block} h-36`} />
        <div className={`${block} h-36`} />
      </div>
    </main>
  );
}
