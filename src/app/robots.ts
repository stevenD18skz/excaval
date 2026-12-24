import type { MetadataRoute } from "next";
import { RUTAS_PROTEGIDAS, URL_SITIO } from "@/lib/sitio";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: [...RUTAS_PROTEGIDAS, "/api"] },
    sitemap: `${URL_SITIO}/sitemap.xml`,
  };
}
