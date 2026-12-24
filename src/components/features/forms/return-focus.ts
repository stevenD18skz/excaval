/** Lo último que se tocó o enfocó en la pantalla, fuera de las hojas: a donde vuelve el foco al cerrarlas. */
let opener: HTMLElement | null = null;

const CONTROL = "a[href], button, input, select, textarea";

/** Se escucha una sola vez para toda la app; el navegador ignora el registro repetido del mismo oyente. */
export function trackOpener() {
  document.addEventListener("focusin", remember, true);
  document.addEventListener("click", remember, true);
}

const HOJA_ABIERTA = "[role=dialog][data-open]";

function remember(e: Event) {
  // Con una hoja abierta, lo que reciba el foco detrás no es el punto de partida.
  if (document.querySelector(HOJA_ABIERTA)) return;
  const el = e.target instanceof Element ? e.target.closest<HTMLElement>(CONTROL) : null;
  if (el && !el.closest("[role=dialog]")) opener = el;
}

/**
 * A dónde va el foco al cerrar una hoja. Las fichas viven en la dirección y al
 * cerrarse el navegador perdía el punto de partida: quien usa teclado o lector
 * de pantalla quedaba al inicio de la página (WCAG 2.4.3).
 */
export function returnFocus(): HTMLElement | boolean {
  // Se cerró para dar paso a otra hoja: el foco es de esa.
  if (document.querySelector(HOJA_ABIERTA)) return false;
  if (opener?.isConnected) return opener;
  const href = opener?.getAttribute("href");
  // La lista se volvió a dibujar: se busca el mismo enlace.
  return (href && document.querySelector<HTMLElement>(`a[href="${CSS.escape(href)}"]`)) || true;
}
