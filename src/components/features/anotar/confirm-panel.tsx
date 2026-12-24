"use client";

import { Button } from "@/components/ui/button";
import { FormBody, FormHeader, SubmitBar, useSubmit } from "@/components/features/forms/form-kit";

/**
 * Confirmación con el monto a la vista antes de anotar plata de un toque
 * ("Ya pagó todo", "Pagar" un sueldo). Evita el toque sin querer en la obra.
 */
export function ConfirmPanel({
  title,
  text,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  title: string;
  text: string;
  confirmLabel: string;
  onConfirm: () => Promise<boolean>;
  onCancel: () => void;
}) {
  const { saving, submit } = useSubmit();
  return (
    <>
      <FormHeader title={title} />
      <FormBody>
        <p className="text-body text-ink">{text}</p>
      </FormBody>
      <SubmitBar
        label={confirmLabel}
        saving={saving}
        onClick={() => void submit(true, onConfirm)}
        secondary={
          <Button type="button" variant="outline" size="lg" className="w-full" onClick={onCancel} disabled={saving}>
            Cancelar
          </Button>
        }
      />
    </>
  );
}
