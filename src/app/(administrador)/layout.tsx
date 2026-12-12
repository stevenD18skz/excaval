import type { Metadata } from "next";
import { verifySession } from "@/lib/auth/dal";
import { Sidebar } from "@/components/layout/sidebar";
import { BottomNav } from "@/components/layout/bottom-nav";
import { StoreHydrator } from "@/components/layout/store-hydrator";
import { DemoBanner } from "@/components/layout/demo-banner";

// El panel no hereda el título de marketing de la raíz, ni se indexa.
export const metadata: Metadata = {
  title: {
    template: "%s · EXCAVAL",
    default: "Administración · EXCAVAL",
  },
  robots: { index: false, follow: false },
};

export default async function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Comprobación real de sesión: si no hay, redirige a /login antes de renderizar.
  await verifySession();

  return (
    <div className="flex min-h-full flex-1 flex-col lg:flex-row">
      <StoreHydrator />
      <Sidebar className="hidden lg:flex" />
      <div className="flex min-h-full flex-1 flex-col lg:h-screen lg:overflow-y-auto">
        <DemoBanner />
        {children}
      </div>
      <BottomNav className="lg:hidden" />
    </div>
  );
}
