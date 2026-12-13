/** Mientras llegan los datos: bloques con la altura de las tarjetas reales (sin saltos). */
export default function Loading() {
  return (
    <main aria-busy="true" className="flex flex-col gap-4 px-4 pt-4 lg:px-6 lg:pt-5">
      <p className="text-meta text-text-2">Cargando datos de EXCAVAL…</p>
      <div className="h-24 animate-pulse border border-divider bg-surface motion-reduce:animate-none" />
      <div className="grid grid-cols-2 gap-3">
        <div className="h-20 animate-pulse border border-divider bg-surface motion-reduce:animate-none" />
        <div className="h-20 animate-pulse border border-divider bg-surface motion-reduce:animate-none" />
      </div>
      <div className="h-32 animate-pulse border border-divider bg-surface motion-reduce:animate-none" />
      <div className="h-32 animate-pulse border border-divider bg-surface motion-reduce:animate-none" />
    </main>
  );
}
