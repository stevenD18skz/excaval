"use client";

import { useState, useId } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatMoney } from "@/lib/excaval/money";

function digitsToAmount(digits: string): number {
  return digits ? parseInt(digits, 10) : 0;
}

function formatDigits(digits: string): string {
  return digits ? digitsToAmount(digits).toLocaleString("es-CO") : "";
}

interface AbonoFormProps {
  /** Saldo pendiente de la factura — tope del abono. */
  max: number;
  onSubmit: (amount: number, note?: string) => void;
  onCancel: () => void;
}

/** Form corto de un solo paso para registrar un abono contra el saldo pendiente. */
export function AbonoForm({ max, onSubmit, onCancel }: AbonoFormProps) {
  const uid = useId();
  const [digits, setDigits] = useState("");
  const [note, setNote] = useState("");

  const amount = digitsToAmount(digits);
  const valid = amount > 0 && amount <= max;

  return (
    <div className="flex flex-col gap-4 border border-ink bg-surface p-4">
      <h3 className="text-section font-semibold text-ink">Anotar abono</h3>

      <div>
        <label htmlFor={`${uid}-monto`} className="text-meta font-semibold text-ink">
          ¿Cuánto abonó?
        </label>
        <div className="mt-1.5 flex min-h-14 items-center gap-1.5 border border-border-control bg-paper px-3.5 focus-ring-within">
          <span aria-hidden className="font-heading text-figure font-bold text-ink">$</span>
          <input
            id={`${uid}-monto`}
            inputMode="numeric"
            autoFocus
            aria-describedby={`${uid}-ayuda`}
            value={formatDigits(digits)}
            onChange={(e) => setDigits(e.target.value.replace(/\D/g, ""))}
            className="tabular w-full bg-transparent text-right font-heading text-figure font-bold text-ink outline-none"
            placeholder="0"
          />
        </div>
        <p
          id={`${uid}-ayuda`}
          className={cn(
            "mt-1.5 text-meta",
            amount > max ? "font-semibold text-status-maintenance-text" : "text-text-2"
          )}
        >
          {amount > max
            ? `Falta por cobrar ${formatMoney(max)}: el abono no puede ser mayor.`
            : `Falta por cobrar: ${formatMoney(max)}`}
        </p>
      </div>

      <div>
        <label htmlFor={`${uid}-nota`} className="text-meta font-semibold text-ink">
          Nota <span className="font-normal text-text-3">(opcional)</span>
        </label>
        <Input
          id={`${uid}-nota`}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Ej: transferencia Bancolombia"
          className="mt-1.5"
        />
      </div>

      <div className="flex gap-2">
        <Button type="button" variant="outline" className="flex-1" onClick={onCancel}>
          Cancelar
        </Button>
        <Button
          type="button"
          className="flex-1"
          disabled={!valid}
          onClick={() => onSubmit(amount, note.trim() || undefined)}
        >
          Guardar abono
        </Button>
      </div>
    </div>
  );
}
