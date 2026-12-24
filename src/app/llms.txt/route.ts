import { COMPANY_PROFILE, SERVICES } from "@/lib/excaval/company-content";
import { DESCRIPCION_SITIO, URL_SITIO } from "@/lib/sitio";

export const dynamic = "force-static";

/** Resumen para asistentes de IA. Sale de los mismos textos de la portada: no se desactualiza aparte. */
export function GET() {
  const texto = `# EXCAVAL

> ${DESCRIPCION_SITIO}

## Servicios

${SERVICES.map((s) => `- ${s.title}: ${s.body}`).join("\n")}

## Contacto

- Teléfono y WhatsApp: ${COMPANY_PROFILE.phone}
- Correo: ${COMPANY_PROFILE.email}
- Dirección: ${COMPANY_PROFILE.address}
- Página: ${URL_SITIO}/
`;
  return new Response(texto, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
