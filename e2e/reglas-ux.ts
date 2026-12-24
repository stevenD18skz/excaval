/**
 * Reglas de UX que una máquina puede comprobar. Se ejecuta dentro de la página y devuelve lo que
 * no se cumple:
 *
 * - WCAG 2.5.8: todo control mide al menos 24 × 24 px (exentos los enlaces dentro de un párrafo).
 * - WCAG 1.3.1: un solo `h1` y títulos sin saltar niveles.
 * - WCAG 3.3.2 y 1.3.5: todo campo tiene etiqueta; correo, clave y teléfono declaran `autocomplete`.
 * - WCAG 1.4.10: nada se sale del ancho de la pantalla.
 * - Un solo `main` y un título de página.
 */
export function medirReglas(): string[] {
  const visible = (e: Element) => {
    const r = e.getBoundingClientRect();
    const s = getComputedStyle(e);
    return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none";
  };
  const nombre = (e: Element) =>
    (e.getAttribute("aria-label") || e.textContent?.trim().replace(/\s+/g, " ") || e.tagName).slice(0, 50);
  const enParrafo = (e: Element) =>
    e.tagName === "A" &&
    [...(e.parentElement?.childNodes ?? [])].some((n) => n.nodeType === 3 && n.textContent?.trim());
  const fallas: string[] = [];

  const hoja = [...document.querySelectorAll("[role=dialog]")].filter(visible).pop();
  const controles = "a[href], button, input:not([type=hidden]), select, textarea, [role=button], [role=radio], [role=tab]";
  for (const e of [...(hoja ?? document).querySelectorAll(controles)].filter(visible)) {
    if (e.closest(".sr-only") || enParrafo(e)) continue;
    const { width, height } = (e.closest("label") ?? e).getBoundingClientRect();
    if (width < 24 || height < 24) fallas.push(`Control pequeño: ${nombre(e)} ${Math.round(width)}×${Math.round(height)}`);
  }

  const niveles = [...document.querySelectorAll("h1, h2, h3, h4, h5, h6")].filter(visible).map((h) => Number(h.tagName[1]));
  niveles.forEach((n, i) => {
    if (i > 0 && n - niveles[i - 1] > 1) fallas.push(`Salto de título: h${niveles[i - 1]} a h${n}`);
  });
  const h1 = niveles.filter((n) => n === 1).length;
  if (h1 !== 1) fallas.push(`Títulos h1: ${h1}`);

  const campos = document.querySelectorAll<HTMLInputElement>("input:not([type=hidden]), select, textarea");
  for (const e of [...campos].filter(visible)) {
    if (!e.labels?.length && !e.getAttribute("aria-label") && !e.getAttribute("aria-labelledby"))
      fallas.push(`Campo sin etiqueta: ${e.name || e.id}`);
    if (["email", "password", "tel"].includes(e.type) && !e.autocomplete) fallas.push(`Sin autocomplete: ${e.name || e.id}`);
  }

  const sobra = document.documentElement.scrollWidth - document.documentElement.clientWidth;
  if (sobra > 1) fallas.push(`Se sale ${sobra} px del ancho`);
  const main = document.querySelectorAll("main, [role=main]").length;
  if (main !== 1) fallas.push(`Elementos main: ${main}`);
  if (document.title.trim().length < 4) fallas.push("Página sin título");
  return fallas;
}
