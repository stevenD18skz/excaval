import AxeBuilder from "@axe-core/playwright";

import { abrir, archivoDeSesion, asentar, expect, hayCredenciales, motivoSinCredenciales, type Rol, test } from "./apoyo";
import { ESTADOS } from "./estados";
import { medirReglas } from "./reglas-ux";

/** WCAG 2.0, 2.1 y 2.2 A/AA (incluye contraste) y las buenas prácticas de axe. */
const REGLAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

for (const [rol, estados] of Object.entries(ESTADOS)) {
  test.describe(rol, () => {
    if (rol !== "PUBLICO") {
      test.skip(!hayCredenciales(rol as Rol), motivoSinCredenciales(rol as Rol));
      test.use({ storageState: async ({}, usar) => usar(archivoDeSesion(rol as Rol)) });
    }

    for (const { nombre, ruta, necesita, pasos = [] } of estados) {
      test(nombre, async ({ page }) => {
        const errores: string[] = [];
        page.on("pageerror", (e) => errores.push(e.message));

        await abrir(page, ruta);
        if (necesita) {
          const dato = page.locator(necesita).locator("visible=true").first();
          const hay = await dato.waitFor({ timeout: 5_000 }).then(() => true, () => false);
          test.skip(!hay, "La base no tiene ahora datos para abrir este estado");
        }
        for (const paso of pasos) await paso(page);
        await asentar(page);
        // Si la ruta limpia su dirección al abrir (?panel=…), Next quita y repone el título.
        await page.waitForFunction(() => document.title.length > 0);

        const { violations } = await new AxeBuilder({ page }).withTags(REGLAS).analyze();
        const hallazgos = violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`);
        expect.soft(hallazgos, "axe-core").toEqual([]);
        expect.soft(await page.evaluate(medirReglas), "Reglas de UX").toEqual([]);
        expect.soft(errores, "Errores de la página").toEqual([]);
      });
    }
  });
}
