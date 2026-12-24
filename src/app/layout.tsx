import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

/**
 * Overpass (licencia OFL) alojada aquí para corregirle dos cosas: el "·" no tiene
 * ancho (se deja a la letra del sistema con unicode-range) y las mayúsculas quedan
 * altas dentro de los botones (ascent/descent centran la línea).
 */
const overpass = localFont({
  src: "./fonts/overpass-latin.woff2",
  weight: "100 900",
  variable: "--font-overpass",
  adjustFontFallback: "Arial",
  declarations: [
    { prop: "ascent-override", value: "95%" },
    { prop: "descent-override", value: "31%" },
    {
      prop: "unicode-range",
      value: "U+0-B6, U+B8-FF, U+131, U+152-153, U+2BB-2BC, U+2C6, U+2DA, U+2DC, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215",
    },
  ],
});

export const metadata: Metadata = {
  title: "EXCAVAL: alquiler de maquinaria pesada en Rionegro, Antioquia",
  description:
    "Excavadoras, retroexcavadoras, volquetas, rodillos y motoniveladoras con operario certificado para tu obra en el oriente antioqueño. Cotiza por WhatsApp.",
};

/** La barra del celular toma el amarillo del encabezado. */
export const viewport: Viewport = {
  themeColor: "#ffc20a",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`${overpass.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-surface text-text">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
