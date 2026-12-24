import "server-only";

type Page<T> = PromiseLike<{ data: T[] | null; error: { message: string } | null }>;

const PAGE = 1000; // tope de filas por consulta de la API de Supabase
/** Cuántos id van en un `in (…)`: cada uno mide 37 letras y la dirección tiene un largo máximo. */
const IDS = 100;

/**
 * Lee todas las filas de una consulta, de a 1000, para no cortar en silencio.
 * La consulta debe ordenar por algo que no se repita (al final, `id`): si no,
 * entre una página y otra se pueden repetir o perder filas.
 */
export async function fetchAll<T>(query: (from: number, to: number) => Page<T>): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await query(from, from + PAGE - 1);
    if (error) throw new Error(`No se pudieron leer los datos: ${error.message}`);
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE) return rows;
  }
}

/** Lee las filas de muchos id, por grupos. */
export async function fetchByIds<T>(
  ids: string[],
  query: (ids: string[], from: number, to: number) => Page<T>
): Promise<T[]> {
  const groups: string[][] = [];
  for (let i = 0; i < ids.length; i += IDS) groups.push(ids.slice(i, i + IDS));
  const rows = await Promise.all(groups.map((group) => fetchAll((from, to) => query(group, from, to))));
  return rows.flat();
}
