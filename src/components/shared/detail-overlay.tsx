"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { FormBody, FormHeader, FormOverlay, type OverlaySize } from "@/components/features/forms/form-kit";
import { usePanelOpen } from "@/components/features/anotar/panel-context";

/**
 * Hoja de una ficha que vive en la dirección (`?factura=`, `?cliente=`, `?maquina=`).
 * Nunca dos hojas encima (D-044): si desde la ficha se abre un formulario, la
 * ficha se aparta y vuelve, ya actualizada, al cerrarlo.
 */
export function DetailOverlay({
  open,
  onClose,
  size = "ficha",
  children,
}: {
  open: boolean;
  onClose: () => void;
  size?: OverlaySize;
  children: ReactNode;
}) {
  const tapada = usePanelOpen();
  return (
    <FormOverlay open={open && !tapada} onOpenChange={(o) => (o ? null : onClose())} size={size}>
      {open ? children : null}
    </FormOverlay>
  );
}

/** La ficha de algo que ya no está: qué pasó y por dónde seguir. */
export function DetailMissing({ title, text, action, onAction }: { title: string; text: string; action: string; onAction: () => void }) {
  return (
    <>
      <FormHeader title={title} />
      <FormBody>
        <p className="text-body text-ink">{text}</p>
        <Button type="button" variant="outline" onClick={onAction}>
          {action}
        </Button>
      </FormBody>
    </>
  );
}
