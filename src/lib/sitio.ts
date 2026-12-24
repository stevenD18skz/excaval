import { COMPANY_PROFILE } from "@/lib/excaval/company-content";

/** Lo que leen los buscadores y WhatsApp al compartir un enlace. Un solo lugar para metadatos, robots, mapa del sitio y JSON-LD (D-055). */

/** Al estrenar dominio propio basta con definir NEXT_PUBLIC_SITE_URL en Vercel. */
export const URL_SITIO = (process.env.NEXT_PUBLIC_SITE_URL || "https://excaval.vercel.app").replace(/\/$/, "");

export const TITULO_SITIO = "EXCAVAL: alquiler de maquinaria pesada en Rionegro, Antioquia";

export const DESCRIPCION_SITIO =
  "Alquiler de excavadoras, retroexcavadoras, volquetas, rodillos y motoniveladoras en el oriente antioqueño, con o sin operario. Cotiza por WhatsApp.";

/** Exigen sesión (proxy.ts) y no salen en buscadores. Todo lo demás es público. */
export const RUTAS_PROTEGIDAS = [
  "/dashboard",
  "/cobros",
  "/pagos",
  "/resumen",
  "/operario",
  "/cuentas",
  "/salidas",
  "/maquinas",
  "/clientes",
  "/presupuesto",
];

/** La empresa en schema.org. Solo lo que ya se lee en la portada. */
export const DATOS_EMPRESA = {
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  "@id": `${URL_SITIO}/#empresa`,
  name: COMPANY_PROFILE.legalName,
  alternateName: "EXCAVAL",
  description: DESCRIPCION_SITIO,
  url: `${URL_SITIO}/`,
  image: `${URL_SITIO}/Maquinas/maquina_1.jpeg`,
  logo: `${URL_SITIO}/icons/icon-512.png`,
  telephone: `+${COMPANY_PROFILE.whatsapp}`,
  email: COMPANY_PROFILE.email,
  address: {
    "@type": "PostalAddress",
    streetAddress: COMPANY_PROFILE.address.replace(/, Antioquia$/, ""),
    addressLocality: "Rionegro",
    addressRegion: "Antioquia",
    addressCountry: "CO",
  },
  areaServed: "Oriente antioqueño",
};
