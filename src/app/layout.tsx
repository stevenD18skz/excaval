import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { DESCRIPCION_SITIO, TITULO_SITIO, URL_SITIO } from "@/lib/sitio";
import "./globals.css";

const barlow = Barlow({ variable: "--font-barlow", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const barlowCondensed = Barlow_Condensed({ variable: "--font-barlow-condensed", subsets: ["latin"], weight: ["600", "700"] });

export const metadata: Metadata = {
  metadataBase: new URL(URL_SITIO),
  title: { default: TITULO_SITIO, template: "%s · EXCAVAL" },
  description: DESCRIPCION_SITIO,
  applicationName: "EXCAVAL",
  // La imagen sale de opengraph-image.jpg. También la usa quien comparte un enlace del panel.
  openGraph: { type: "website", siteName: "EXCAVAL", locale: "es_CO", title: TITULO_SITIO, description: DESCRIPCION_SITIO, url: "/" },
  twitter: { card: "summary_large_image", title: TITULO_SITIO, description: DESCRIPCION_SITIO },
  icons: { apple: "/icons/apple-touch-icon.png" },
  // Los números de factura y las horas no son teléfonos: sin esto, iPhone los vuelve enlaces.
  formatDetection: { telephone: false },
};

/** La barra del celular sigue el negro del encabezado. */
export const viewport: Viewport = {
  themeColor: "#141414",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es-CO" className={`${barlow.variable} ${barlowCondensed.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-surface text-text">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
