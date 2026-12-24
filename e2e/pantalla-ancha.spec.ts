import { abrir, archivoDeSesion, expect, hayCredenciales, motivoSinCredenciales, test } from "./apoyo";

/**
 * En un monitor grande el contenido usa el ancho (D-052): ninguna pantalla queda pegada a la
 * izquierda con la mitad vacía, y ninguna se sale. Se mide hasta dónde llega lo que se ve.
 */
test.skip(!hayCredenciales("OWNER"), motivoSinCredenciales("OWNER"));
test.use({ storageState: async ({}, usar) => usar(archivoDeSesion("OWNER")) });

const RUTAS = [
  "/dashboard",
  "/cobros",
  "/cobros?tab=clientes",
  "/pagos",
  "/pagos?tab=gastos",
  "/pagos?tab=nomina",
  "/maquinas",
  "/clientes",
  "/presupuesto",
  "/presupuesto?maquina=EX-01",
  "/resumen",
  "/resumen?ver=maquinas",
  "/resumen?ver=mes",
];

for (const ruta of RUTAS) {
  test(`${ruta} usa el ancho`, async ({ page }, info) => {
    test.skip(info.project.name !== "escritorio", "Solo escritorio");
    for (const ancho of [1366, 1920, 2560]) {
      await page.setViewportSize({ width: ancho, height: 1200 });
      await abrir(page, ruta);
      const m = await page.evaluate(() => {
        const main = document.querySelector("main")!;
        const caja = main.getBoundingClientRect();
        // Superficies con contenido (tarjetas, listas y gráficas) debajo de la franja negra:
        // todas llevan la línea de --shadow-card.
        const derecha = [...main.querySelectorAll("*")]
          .filter((e) => !e.closest(".band") && e.getBoundingClientRect().width > 0)
          .filter((e) => getComputedStyle(e).boxShadow.includes("rgba(20, 20, 20, 0.2)"))
          .map((e) => e.getBoundingClientRect().right);
        return { ocupa: (Math.max(...derecha) - caja.left) / caja.width, sobra: main.scrollWidth - main.clientWidth };
      });
      expect.soft(m.ocupa, `${ancho} px: hasta dónde llega el contenido`).toBeGreaterThan(0.9);
      expect.soft(m.sobra, `${ancho} px: se sale del ancho`).toBeLessThanOrEqual(1);
    }
  });
}
