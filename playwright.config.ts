import { existsSync } from "node:fs";

import { defineConfig } from "@playwright/test";

// Supabase y usuarios de prueba (TEST_*). El archivo no se sube a git.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const PUERTO = 3111;
/** Para revisar un despliegue: PLAYWRIGHT_BASE_URL=https://… pnpm test:e2e */
const urlExterna = process.env.PLAYWRIGHT_BASE_URL || undefined;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  workers: 4,
  reporter: "list",
  expect: { timeout: 15_000 },
  use: {
    baseURL: urlExterna ?? `http://localhost:${PUERTO}`,
    // El Chrome instalado en el equipo: no hay que descargar otro navegador.
    channel: "chrome",
    locale: "es-CO",
    timezoneId: "America/Bogota",
    actionTimeout: 15_000,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "sesiones", testMatch: /sesiones\.setup\.ts/ },
    {
      name: "celular",
      dependencies: ["sesiones"],
      use: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
    },
    {
      name: "escritorio",
      dependencies: ["sesiones"],
      use: { viewport: { width: 1366, height: 800 } },
    },
  ],
  // La versión de producción, no `next dev`: es lo que se publica y no trae el indicador de desarrollo.
  webServer: urlExterna
    ? undefined
    : {
        command: `pnpm build && pnpm start --port ${PUERTO}`,
        url: `http://localhost:${PUERTO}/login`,
        reuseExistingServer: false,
        timeout: 240_000,
      },
});
