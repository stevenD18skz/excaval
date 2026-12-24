/** Mientras llegan los datos: título, panel y tarjetas con la altura de lo real, sin saltos. */
export function ScreenSkeleton() {
  const block = "animate-pulse rounded-lg bg-surface-strong motion-reduce:animate-none";
  return (
    <main aria-busy="true" className="flex flex-1 flex-col px-4 lg:px-8">
      <p role="status" className="flex min-h-16 items-center text-title font-bold tracking-[-.02em] text-text-3 lg:min-h-20">
        Cargando…
      </p>
      <div className="flex max-w-[1240px] flex-col gap-6 pt-2">
        <div className="h-60 rounded-lg bg-ink lg:h-52" />
        <div className={`${block} h-36`} />
        <div className={`${block} h-36`} />
        <div className={`${block} h-36`} />
      </div>
    </main>
  );
}
