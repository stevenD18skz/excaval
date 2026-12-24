export function initials(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

/** Sin tildes ni mayúsculas: "construccion" encuentra "Construcción". */
export function norm(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

/** ¿Alguno de estos textos contiene lo que se buscó? Sin búsqueda, todo coincide. */
export function matches(query: string, ...fields: (string | null | undefined)[]): boolean {
  const q = norm(query.trim());
  return !q || fields.some((f) => f && norm(f).includes(q));
}

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f-]{36}$/i.test(value);
}
