"use client";

import NextLink from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";

type EnlaceProps = Omit<ComponentProps<typeof NextLink>, "href"> & { href: string };

/**
 * Enlace del panel (D-056). Los datos ya están en el celular: si solo cambia lo que va
 * después del "?" (una ficha, un filtro), se cambia la dirección sin preguntarle al servidor.
 */
export default function Enlace({ href, onNavigate, ...props }: EnlaceProps) {
  const pathname = usePathname();
  const aqui = href.split("?")[0] === pathname;
  return (
    <NextLink
      href={href}
      // Una pantalla se trae completa por adelantado; una ficha no, que son muchas por pantalla.
      prefetch={!href.includes("?")}
      onNavigate={(e) => {
        onNavigate?.(e);
        if (!aqui) return;
        e.preventDefault();
        if (href !== window.location.pathname + window.location.search) window.history.pushState(null, "", href);
      }}
      {...props}
    />
  );
}
