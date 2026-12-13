import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { verifySession } from "@/lib/auth/dal";
import { loadSnapshot } from "@/lib/excaval/snapshot";
import { ExcavalDataProvider } from "@/lib/excaval/data-context";
import { PanelProvider } from "@/components/features/anotar/panel-context";
import { Sidebar } from "@/components/layout/sidebar";
import { BottomNav } from "@/components/layout/bottom-nav";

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
  // Sesión y empresa: sin sesión va a /login. Los datos se leen con RLS.
  const member = await verifySession();
  // El operario tiene su propia pantalla, sin nada de plata (D-038).
  if (member.role === "operator") redirect("/operario");
  const data = await loadSnapshot(member);

  return (
    <ExcavalDataProvider value={data}>
      <PanelProvider>
        <div className="flex min-h-full flex-1 flex-col lg:flex-row">
          <Sidebar className="hidden lg:flex print:hidden" />
          <div className="flex min-h-full flex-1 flex-col lg:h-screen lg:overflow-y-auto print:h-auto print:overflow-visible">
            {children}
          </div>
          <BottomNav className="lg:hidden print:hidden" />
        </div>
      </PanelProvider>
    </ExcavalDataProvider>
  );
}
