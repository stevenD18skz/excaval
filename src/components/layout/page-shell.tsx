import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { MobileHeader, type BackLink } from "./mobile-header";
import { DesktopTopbar } from "./desktop-topbar";

interface PageShellProps {
  title: string;
  /** Dato corto bajo el título (la fecha en Inicio). */
  subtitle?: string;
  /** Pantallas que no están en la barra de abajo: a cuál se vuelve (solo celular; en escritorio está el menú). */
  back?: BackLink;
  /** Botones a la derecha del título, solo escritorio. */
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** Armazón de todas las pantallas: título, contenido y nada más. Un solo árbol para celular y escritorio. */
export function PageShell({ title, subtitle, back, actions, children, className }: PageShellProps) {
  return (
    <>
      <MobileHeader title={title} subtitle={subtitle} back={back} className="lg:hidden print:hidden" />
      <DesktopTopbar title={title} subtitle={subtitle} actions={actions} className="hidden lg:flex print:hidden" />
      <main id="contenido" tabIndex={-1} className="w-full outline-none">
        <div className={cn("flex w-full max-w-[1240px] flex-col gap-6 px-4 pt-2 pb-32 lg:px-8 lg:pt-3 lg:pb-12 print:max-w-none print:p-0", className)}>
          {children}
        </div>
      </main>
    </>
  );
}
