import { expect, test } from "@playwright/test";

import { entrar, hayCredenciales, motivoSinCredenciales } from "./apoyo";

test("una clave mala se explica y conserva el correo", async ({ page }) => {
  await page.goto("/login");
  await page.locator("#email").fill("nadie@ejemplo.com");
  await page.locator("#password").fill("clave-incorrecta");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.locator("form [role=alert]")).toBeVisible();
  await expect(page.locator("#email")).toHaveValue("nadie@ejemplo.com");
});

test("sin señal dice «Sin conexión» y conserva el correo", async ({ page }) => {
  await page.goto("/login");
  await page.locator("#email").fill("nadie@ejemplo.com");
  await page.locator("#password").fill("cualquiera");
  await page.route("**/*", (ruta) => (ruta.request().method() === "POST" ? ruta.abort() : ruta.continue()));
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.locator("form [role=alert]")).toContainText("Sin conexión");
  await expect(page.locator("#email")).toHaveValue("nadie@ejemplo.com");
});

test("el socio entra y llega a la página que buscaba", async ({ page }) => {
  test.skip(!hayCredenciales("OWNER"), motivoSinCredenciales("OWNER"));
  await page.goto("/pagos?tab=gastos");
  await expect(page).toHaveURL(/\/login/);
  await entrar(page, "OWNER");
  await expect(page).toHaveURL(/\/pagos\?tab=gastos/, { timeout: 30_000 });
});
