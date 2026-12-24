/** Mientras llegan los datos: el mismo encabezado amarillo y bloques con la altura de lo real, sin saltos. */
export function ScreenSkeleton() {
  const block = "animate-pulse rounded-lg bg-surface-strong motion-reduce:animate-none";
  return (
    <main aria-busy="true" className="flex flex-1 flex-col">
      <div className="bg-accent-500 px-3 pb-3 lg:px-6 lg:pb-5">
        <p role="status" className="flex min-h-16 items-center px-1 text-title font-extrabold text-ink lg:min-h-20">
          Cargando…
        </p>
        <div className="h-[166px] rounded-lg border-[3px] border-ink lg:h-[130px]" />
      </div>
      <div className="flex flex-col gap-6 px-3 pt-5 lg:px-6 lg:pt-6">
        <div className={`${block} h-14`} />
        <div className={`${block} h-52`} />
        <div className={`${block} h-52`} />
      </div>
    </main>
  );
}
