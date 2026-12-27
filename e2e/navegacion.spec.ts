import { abrir, archivoDeSesion, expect, hayCredenciales, motivoSinCredenciales, test } from "./apoyo";

/** Moverse por el panel no espera al servidor: los datos ya están en el celular (D-056). */

test.skip(!hayCredenciales("OWNER"), motivoSinCredenciales("OWNER"));
test.use({ storageState: async ({}, usar) => usar(archivoDeSesion("OWNER")) });

test("pestañas, filtros y fichas abren sin preguntarle al servidor", async ({ page }) => {
  await abrir(page, "/dashboard");
  await page.waitForLoadState("networkidle");
  // Si la página se recargara entera, esta marca se perdería.
  await page.evaluate(() => Object.assign(window, { sinRecargar: true }));
  await page.route(/[?&]_rsc=/, (ruta) => ruta.abort());

  const menu = page.getByRole("navigation", { name: "Menú principal" }).locator("visible=true");
  await menu.getByRole("link", { name: "Resultados", exact: true }).click();
  await expect(page.locator("h1:visible")).toHaveText("Resultados");
  await page.getByRole("group", { name: "Sección de resultados" }).getByRole("button", { name: "Máquinas" }).click();
  await expect(page).toHaveURL(/ver=maquinas/);

  await menu.getByRole("link", { name: "Máquinas", exact: true }).click();
  await expect(page.locator("h1:visible")).toHaveText("Máquinas");
  await page.locator('a[href*="maquina="]:visible').first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page).toHaveURL(/\/maquinas$/);

  expect(await page.evaluate(() => "sinRecargar" in window)).toBe(true);
});

test("las fotos de las máquinas no se bajan otra vez en cada visita", async ({ page }) => {
  const fotos = async () => {
    await abrir(page, "/maquinas");
    return page.locator('main img[src*="maquinas"]').evaluateAll((imgs) => imgs.map((i) => i.getAttribute("src")));
  };
  const primera = await fotos();
  expect(primera.length).toBeGreaterThan(0);
  expect(await fotos()).toEqual(primera);
});
