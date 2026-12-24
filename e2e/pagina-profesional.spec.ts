import { abrir, archivoDeSesion, expect, hayCredenciales, motivoSinCredenciales, test } from "./apoyo";

/** Lo que distingue una página terminada de una plantilla (D-055). Lo medible por pantalla está en reglas-ux.ts. */

const SITIO = (process.env.NEXT_PUBLIC_SITE_URL || "https://excaval.vercel.app").replace(/\/$/, "");
const PANTALLAS: Record<string, string> = {
  "/dashboard": "Inicio",
  "/cobros": "Cobros",
  "/pagos": "Pagos",
  "/maquinas": "Máquinas",
  "/clientes": "Clientes",
  "/presupuesto": "Cotizar",
  "/resumen": "Resultados",
};

test("la portada se puede encontrar y compartir", async ({ page }) => {
  await abrir(page, "/");
  const meta = (nombre: string) => page.locator(`meta[name="${nombre}"], meta[property="${nombre}"]`).getAttribute("content");

  expect((await page.title()).length).toBeLessThanOrEqual(70);
  const descripcion = (await meta("description"))!;
  expect(descripcion.length).toBeGreaterThanOrEqual(100);
  expect(descripcion.length).toBeLessThanOrEqual(170);
  // Google trata igual la dirección con y sin la barra final.
  expect((await page.locator('link[rel="canonical"]').getAttribute("href"))!.replace(/\/$/, "")).toBe(SITIO);
  await expect(page.locator("html")).toHaveAttribute("lang", "es-CO");
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveCount(1);
  await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);

  expect(await meta("og:locale")).toBe("es_CO");
  expect(await meta("og:image:alt")).toBeTruthy();
  expect([await meta("og:image:width"), await meta("og:image:height")]).toEqual(["1200", "630"]);
  const imagen = await page.request.get(new URL((await meta("og:image"))!).pathname);
  expect(imagen.status()).toBe(200);
  // WhatsApp descarta la vista previa de imágenes pesadas.
  expect((await imagen.body()).length).toBeLessThan(300_000);

  const empresa = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect(empresa["@type"]).toBe("LocalBusiness");
  // Los datos para buscadores son los mismos que ve la gente.
  await expect(page.locator(`a[href="mailto:${empresa.email}"]`)).toBeVisible();
});

test("los buscadores ven la portada y no la administración", async ({ page }) => {
  const robots = await (await page.request.get("/robots.txt")).text();
  for (const ruta of [...Object.keys(PANTALLAS), "/operario", "/api"]) expect(robots).toContain(`Disallow: ${ruta}`);
  expect(robots).toContain(`Sitemap: ${SITIO}/sitemap.xml`);

  const mapa = await (await page.request.get("/sitemap.xml")).text();
  expect([...mapa.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1])).toEqual([`${SITIO}/`]);
  expect((await page.request.get("/llms.txt")).status()).toBe(200);

  await abrir(page, "/login");
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
});

test("cada respuesta lleva las cabeceras de seguridad", async ({ page }) => {
  const cabeceras = (await page.request.get("/")).headers();
  expect(cabeceras["x-content-type-options"]).toBe("nosniff");
  expect(cabeceras["content-security-policy"]).toContain("object-src 'none'");
  expect(cabeceras["permissions-policy"]).toContain("camera=()");
  expect(cabeceras["cross-origin-opener-policy"]).toBe("same-origin-allow-popups");
  expect(cabeceras["x-powered-by"]).toBeUndefined();
});

test.describe("panel", () => {
  test.skip(!hayCredenciales("OWNER"), motivoSinCredenciales("OWNER"));
  test.use({ storageState: async ({}, usar) => usar(archivoDeSesion("OWNER")) });

  test("cada pantalla tiene su título en la pestaña y en el h1", async ({ page }) => {
    test.slow();
    for (const [ruta, titulo] of Object.entries(PANTALLAS)) {
      await abrir(page, ruta);
      await expect(page, ruta).toHaveTitle(`${titulo} · EXCAVAL`);
      await expect(page.locator("h1:visible"), ruta).toHaveText(titulo);
    }
  });

  test("mientras carga también hay un h1", async ({ page }) => {
    const html = await (await page.request.get("/dashboard")).text();
    expect(html).toMatch(/<h1[^>]*>Cargando…<\/h1>/);
  });
});
