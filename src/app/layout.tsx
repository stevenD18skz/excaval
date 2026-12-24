import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

/** Archivo (licencia OFL), alojada aquí: la app no pide nada a servidores de letras. */
const archivo = localFont({
  src: "./fonts/archivo-latin.woff2",
  weight: "100 900",
  variable: "--font-archivo",
  adjustFontFallback: "Arial",
});

export const metadata: Metadata = {
  title: "EXCAVAL: alquiler de maquinaria pesada en Rionegro, Antioquia",
  description:
    "Excavadoras, retroexcavadoras, volquetas, rodillos y motoniveladoras con operario certificado para tu obra en el oriente antioqueño. Cotiza por WhatsApp.",
};

/** La barra del celular toma el color del suelo de la app. */
export const viewport: Viewport = {
  themeColor: "#f3f4f6",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`${archivo.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-surface text-text">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
