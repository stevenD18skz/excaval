import { mkdirSync } from "node:fs";

import { type Page, test as base } from "@playwright/test";

export type Rol = "OWNER" | "SECRETARY" | "ACCOUNTANT" | "OPERATOR";
export const ROLES: Rol[] = ["OWNER", "SECRETARY", "ACCOUNTANT", "OPERATOR"];

export const credenciales = (rol: Rol) => ({
  correo: process.env[`TEST_${rol}_EMAIL`] ?? "",
  clave: process.env[`TEST_${rol}_PASSWORD`] ?? "",
});
export const hayCredenciales = (rol: Rol) => Boolean(credenciales(rol).correo && credenciales(rol).clave);
export const motivoSinCredenciales = (rol: Rol) => `Define TEST_${rol}_EMAIL y TEST_${rol}_PASSWORD en .env.local`;

const CARPETA = "e2e/.sesiones";
export function archivoDeSesion(rol: Rol) {
  mkdirSync(CARPETA, { recursive: true });
  return `${CARPETA}/${rol}.json`;
}

export async function entrar(page: Page, rol: Rol) {
  const { correo, clave } = credenciales(rol);
  await page.locator("#email").fill(correo);
  await page.locator("#password").fill(clave);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
}

/**
 * `page` no puede guardar nada: todo POST (Server Actions, Supabase) se corta antes de salir.
 * Las pruebas corren contra la base real del proyecto, así que solo miran.
 */
export const test = base.extend({
  page: async ({ page }, usar) => {
    await page.route("**/*", (ruta) => (ruta.request().method() === "POST" ? ruta.abort() : ruta.continue()));
    await usar(page);
  },
});
export { expect } from "@playwright/test";

/** Espera a que terminen las transiciones: a media animación el contraste medido es falso. */
export async function asentar(page: Page) {
  await page.waitForTimeout(400);
  await page.waitForFunction(() =>
    document
      .getAnimations()
      // Las que siguen el desplazamiento (la línea del encabezado) nunca terminan: no cuentan.
      .every((a) => a.timeline !== document.timeline || a.playState !== "running" || a.effect?.getComputedTiming().endTime === Infinity),
  );
}

export async function abrir(page: Page, ruta: string) {
  await page.goto(ruta);
  // Mientras carga también hay un h1 ("Cargando…"): se espera el de la pantalla.
  await page.locator("main:not([aria-busy])").first().waitFor();
  await page.locator("h1:visible").first().waitFor();
  // Next envía el título de la página un momento después que el contenido.
  await page.waitForFunction(() => document.title.length > 0);
  await asentar(page);
}

/** Toca el primer control visible con ese nombre; si hay una hoja abierta, solo busca en ella. */
export async function tocar(page: Page, nombre: RegExp, selector = "button, a[href], [role=radio], [role=tab], label") {
  const control = await page.waitForFunction(
    ({ fuente, banderas, selector }) => {
      const re = new RegExp(fuente, banderas);
      const visible = (e: Element) => {
        const r = e.getBoundingClientRect();
        return r.width > 1 && r.height > 1 && getComputedStyle(e).visibility !== "hidden";
      };
      const hoja = [...document.querySelectorAll("[role=dialog]")].filter(visible).pop();
      return [...(hoja ?? document).querySelectorAll(selector)].find(
        (e) => visible(e) && re.test((e.getAttribute("aria-label") || e.textContent || "").trim()),
      );
    },
    { fuente: nombre.source, banderas: nombre.flags, selector },
    { timeout: 15_000 },
  );
  await control.asElement()!.click();
  await asentar(page);
}
