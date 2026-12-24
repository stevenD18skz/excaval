import type { MetadataRoute } from "next";
import { URL_SITIO } from "@/lib/sitio";

/** Solo lo público: la portada. La entrada y la administración no se indexan. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${URL_SITIO}/`, changeFrequency: "monthly", priority: 1 }];
}
