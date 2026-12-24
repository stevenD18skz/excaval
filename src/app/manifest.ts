import type { MetadataRoute } from "next";

/** La app se instala en la pantalla de inicio de Android (D-006 etapa B, D-019). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "EXCAVAL · Administración",
    short_name: "EXCAVAL",
    description: "Cobros, pagos y máquinas de EXCAVAL.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#141414",
    theme_color: "#141414",
    lang: "es-CO",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
