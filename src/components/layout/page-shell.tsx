import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { MobileHeader, type BackLink } from "./mobile-header";
import { DesktopTopbar } from "./desktop-topbar";

interface PageShellProps {
  title: string;
  /** El letrero con la cifra de la pantalla (`<Sign />`). */
  sign?: ReactNode;
  /** Pantallas que no están en la barra de abajo: a cuál se vuelve (solo celular; en escritorio está el menú). */
  back?: BackLink;
  /** Botones a la derecha del título, solo escritorio. */
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** Armazón de todas las pantallas: encabezado amarillo, letrero y contenido sobre gris. Un solo árbol para celular y escritorio. */
export function PageShell({ title, sign, back, actions, children, className }: PageShellProps) {
  return (
    <>
      <MobileHeader title={title} back={back} className="lg:hidden print:hidden" />
      <DesktopTopbar title={title} actions={actions} className="hidden lg:flex print:hidden" />
      <main id="contenido" tabIndex={-1} className="w-full outline-none">
        {sign ? <div className="print:hidden">{sign}</div> : null}
        <div className={cn("flex w-full flex-col gap-6 px-3 pt-5 pb-28 lg:px-6 lg:pt-6 lg:pb-12 print:p-0", className)}>{children}</div>
      </main>
    </>
  );
}
