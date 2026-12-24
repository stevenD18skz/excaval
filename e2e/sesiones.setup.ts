import { expect, test } from "@playwright/test";

import { archivoDeSesion, entrar, hayCredenciales, motivoSinCredenciales, ROLES } from "./apoyo";

// Entra una vez por rol y guarda la sesión, para no repetir el inicio de sesión en cada prueba.
for (const rol of ROLES) {
  test(`sesión de ${rol}`, async ({ page }) => {
    test.skip(!hayCredenciales(rol), motivoSinCredenciales(rol));
    await page.goto("/login");
    await entrar(page, rol);
    await expect(page).toHaveURL(rol === "OPERATOR" ? /\/operario/ : /\/dashboard/, { timeout: 30_000 });
    await page.context().storageState({ path: archivoDeSesion(rol) });
  });
}
