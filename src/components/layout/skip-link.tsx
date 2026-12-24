/** Primer Tab de la página: salta el menú y va directo al contenido (WCAG 2.4.1). Solo se ve con el foco. */
export function SkipLink() {
  return (
    <a
      href="#contenido"
      className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:flex focus:min-h-12 focus:items-center focus:rounded-md focus:bg-ink focus:px-4 focus:text-body focus:font-semibold focus:text-paper"
    >
      Saltar al contenido
    </a>
  );
}
