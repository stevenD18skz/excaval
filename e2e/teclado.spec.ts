import type { Page } from "@playwright/test";

import { abrir, archivoDeSesion, asentar, expect, hayCredenciales, motivoSinCredenciales, test } from "./apoyo";

/** Solo teclado: Enter abre, Tab no se sale de la hoja, Escape cierra y el foco vuelve a donde estaba. */
test.skip(!hayCredenciales("OWNER"), motivoSinCredenciales("OWNER"));
test.use({ storageState: async ({}, usar) => usar(archivoDeSesion("OWNER")) });

const enfocado = (page: Page) =>
  page.evaluate(() => {
    const e = document.activeElement as HTMLElement;
    const estilo = getComputedStyle(e.closest(".focus-ring-within") ?? e);
    return {
      nombre: (e.getAttribute("aria-label") || e.textContent || e.tagName).trim().replace(/\s+/g, " ").slice(0, 60),
      enHoja: !!e.closest("[role=dialog]") || e.hasAttribute("data-base-ui-focus-guard"),
      esGuardia: e.hasAttribute("data-base-ui-focus-guard"),
      anillo: estilo.outlineStyle !== "none" && parseFloat(estilo.outlineWidth) >= 2,
    };
  });

test("el primer Tab ofrece «Saltar al contenido»", async ({ page }) => {
  await abrir(page, "/dashboard");
  await page.keyboard.press("Tab");
  const saltar = page.getByRole("link", { name: "Saltar al contenido" });
  await expect(saltar).toBeFocused();
  expect((await saltar.boundingBox())!.width).toBeGreaterThan(40);
  await page.keyboard.press("Enter");
  await expect(page.locator("#contenido")).toBeFocused();
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => !!document.activeElement?.closest("main"))).toBe(true);
});

const HOJAS: [nombre: string, ruta: string, abre: (page: Page) => ReturnType<Page["locator"]>][] = [
  ["Avisos", "/dashboard", (p) => p.getByRole("button", { name: /Avisos/ })],
  ["Buscar", "/dashboard", (p) => p.getByRole("button", { name: /^Buscar/ })],
  ["Tu cuenta", "/dashboard", (p) => p.getByRole("button", { name: /tu cuenta|Socio de prueba/ })],
  ["Anotar", "/dashboard", (p) => p.getByRole("button", { name: /Anotar/ })],
  ["Aprobaciones", "/dashboard", (p) => p.getByRole("button", { name: /pagos? por aprobar/ })],
  ["Ficha de factura", "/cobros", (p) => p.locator("main li [data-detail]")],
  ["Ya pagué", "/pagos", (p) => p.getByRole("button", { name: "Ya pagué" })],
  ["Pagar la quincena", "/pagos?tab=nomina", (p) => p.getByRole("button", { name: /Pagar (la quincena|a los)/ })],
  ["Ficha de gasto", "/pagos?tab=gastos", (p) => p.locator("main li [data-detail]")],
  ["Ficha de máquina", "/maquinas", (p) => p.getByRole("link", { name: /VQ-01/ })],
  ["Ficha de cliente", "/clientes", (p) => p.locator('main li a[href*="cliente="]')],
];

for (const [nombre, ruta, abre] of HOJAS) {
  test(`${nombre}: el foco entra, no se sale y vuelve`, async ({ page }, info) => {
    test.skip(nombre === "Ficha de cliente" && info.project.name === "escritorio", "En escritorio la ficha del cliente está al lado, no en una hoja");
    await abrir(page, ruta);
    const boton = abre(page).locator("visible=true").first();
    test.skip(!(await boton.count()), "La base no tiene ahora datos para abrir esta hoja");

    await boton.focus();
    const antes = (await enfocado(page)).nombre;
    await page.keyboard.press("Enter");
    const hoja = page.locator("[role=dialog]:visible");
    await hoja.first().waitFor();
    await asentar(page);
    expect((await enfocado(page)).enHoja, "El foco entra a la hoja").toBe(true);

    for (let i = 0; i < 14; i++) {
      await page.keyboard.press("Tab");
      await page.waitForTimeout(60); // ritmo de una persona
      const f = await enfocado(page);
      expect(f.enHoja, `El foco se salió a «${f.nombre}»`).toBe(true);
      if (!f.esGuardia) expect(f.anillo, `Sin anillo de foco en «${f.nombre}»`).toBe(true);
    }

    await page.keyboard.press("Escape");
    await expect(hoja).toHaveCount(0);
    await expect.poll(async () => (await enfocado(page)).nombre, "El foco vuelve a lo que abrió la hoja").toBe(antes);
  });
}
