import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const barlow = Barlow({ variable: "--font-barlow", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const barlowCondensed = Barlow_Condensed({ variable: "--font-barlow-condensed", subsets: ["latin"], weight: ["600", "700"] });

export const metadata: Metadata = {
  title: "EXCAVAL: alquiler de maquinaria pesada en Rionegro, Antioquia",
  description:
    "Excavadoras, retroexcavadoras, volquetas, rodillos y motoniveladoras con operario certificado para tu obra en el oriente antioqueño. Cotiza por WhatsApp.",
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
    <html lang="es" className={`${barlow.variable} ${barlowCondensed.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-surface text-text">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
