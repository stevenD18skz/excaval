"use client";

import { useState, useId } from "react";
import { Check, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import { useIsDesktop } from "@/lib/use-is-desktop";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Plate } from "@/components/shared/plate";
import type { NewMaintenanceInput } from "@/lib/excaval/actions";
import type { Machine } from "@/lib/excaval/types";

const DAY_OPTIONS = [1, 2, 3, 5, 8, 15];

function digitsToAmount(digits: string): number {
  return digits ? parseInt(digits, 10) : 0;
}

function formatDigits(digits: string): string {
  return digits ? digitsToAmount(digits).toLocaleString("es-CO") : "";
}

function MaintenanceFormBody({
  machine,
  onSubmit,
}: {
  machine: Machine;
  onSubmit: (input: NewMaintenanceInput) => void;
}) {
  const uid = useId();
  const [reason, setReason] = useState("");
  const [days, setDays] = useState(3);
  const [costDigits, setCostDigits] = useState("");
  const [hasInvoice, setHasInvoice] = useState(false);

  const cost = digitsToAmount(costDigits);
  const valid = reason.trim().length > 2 && days > 0;

  function handleSubmit() {
    if (!valid) return;
    onSubmit({
      machineCode: machine.code,
      reason: reason.trim(),
      estimatedDays: days,
      cost,
      hasInvoice,
    });
  }

  return (
    <div className="flex flex-col gap-0">
      <div className="flex min-h-16 items-center gap-2.5 border-b border-divider py-3 pr-16 pl-4">
        <Plate variant="dark">{machine.code}</Plate>
        <span className="text-meta font-semibold text-text-2">Mandar al taller</span>
      </div>

      <div className="flex flex-col gap-4 overflow-y-auto p-4">
        <div>
          <h2 className="font-heading text-figure font-bold text-ink">¿Qué le pasa a la máquina?</h2>
          <p className="mt-1 text-meta text-text-2">{machine.name}</p>
        </div>

        <div>
          <label htmlFor={`${uid}-motivo`} className="text-meta font-semibold text-ink">
            Motivo
          </label>
          <Input
            id={`${uid}-motivo`}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Ej: cambio de orugas, reparación de motor"
            className="mt-1.5"
            autoFocus
          />
        </div>

        <fieldset>
          <legend className="text-meta font-semibold text-ink">¿Cuántos días va a estar parada?</legend>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            {DAY_OPTIONS.map((d) => {
              const active = d === days;
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDays(d)}
                  className={cn(
                    "min-h-12 min-w-12 border text-body font-semibold",
                    active
                      ? "border-ink bg-ink text-accent-500"
                      : "border-border-control bg-paper text-text-2 hover:bg-surface"
                  )}
                >
                  {d}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div>
          <label htmlFor={`${uid}-costo`} className="text-meta font-semibold text-ink">
            ¿Cuánto ya pagaste? <span className="font-normal text-text-3">(opcional)</span>
          </label>
          <div className="mt-1.5 flex min-h-14 items-center gap-1.5 border border-border-control bg-paper px-3.5 focus-ring-within">
            <span aria-hidden className="font-heading text-figure font-bold text-ink">$</span>
            <input
              id={`${uid}-costo`}
              aria-describedby={`${uid}-costo-ayuda`}
              inputMode="numeric"
              value={formatDigits(costDigits)}
              onChange={(e) => setCostDigits(e.target.value.replace(/\D/g, ""))}
              className="tabular w-full bg-transparent text-right font-heading text-figure font-bold text-ink outline-none"
              placeholder="0"
            />
          </div>
          <p id={`${uid}-costo-ayuda`} className="mt-1.5 text-meta text-text-2">
            Se anota como gasto de Reparaciones. Si el taller todavía no ha cobrado, déjalo en 0.
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={hasInvoice}
          onClick={() => setHasInvoice((v) => !v)}
          className={cn(
            "flex min-h-16 items-center gap-3 border p-3 text-left",
            hasInvoice ? "border-2 border-ink bg-accent-100" : "border-border-control bg-paper"
          )}
        >
          <span
            aria-hidden
            className={cn(
              "flex h-7 w-7 shrink-0 items-center justify-center border-2 border-ink",
              hasInvoice ? "bg-ink text-accent-500" : "bg-paper"
            )}
          >
            {hasInvoice ? <Check className="h-5 w-5" strokeWidth={3} /> : null}
          </span>
          <FileText aria-hidden className="h-5 w-5 shrink-0 text-ink" strokeWidth={1.8} />
          <span className="text-body font-semibold text-ink">El taller dio factura en papel</span>
        </button>
      </div>

      <div className="border-t border-divider p-4">
        <Button type="button" size="lg" className="w-full" disabled={!valid} onClick={handleSubmit}>
          Mandar al taller
        </Button>
      </div>
    </div>
  );
}

interface MaintenanceFormOverlayProps {
  machine: Machine | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (input: NewMaintenanceInput) => void;
}

/** Mini-form al enviar una máquina a mantenimiento: motivo, días y costo. Sheet en móvil, Dialog en escritorio. */
export function MaintenanceFormOverlay({
  machine,
  open,
  onOpenChange,
  onSubmit,
}: MaintenanceFormOverlayProps) {
  const isDesktop = useIsDesktop();
  if (!machine) return null;

  return (
    <>
      <Sheet open={open && isDesktop === false} onOpenChange={onOpenChange}>
        <SheetContent
            overlayClassName="lg:hidden"
          side="bottom"
          className="max-h-[92%] gap-0 rounded-none border-t-[3px] border-accent-500 bg-paper p-0 shadow-none lg:hidden"
        >
          <MaintenanceFormBody key={machine.code} machine={machine} onSubmit={onSubmit} />
        </SheetContent>
      </Sheet>

      <Dialog open={open && isDesktop === true} onOpenChange={onOpenChange}>
        <DialogContent overlayClassName="hidden lg:block" className="hidden max-h-[88%] w-full max-w-[520px] gap-0 overflow-y-auto rounded-none border border-ink border-t-[3px] border-t-accent-500 bg-paper p-0 shadow-[0_24px_60px_rgba(20,20,20,.35)] ring-0 sm:max-w-[520px] lg:block">
          <MaintenanceFormBody key={machine.code} machine={machine} onSubmit={onSubmit} />
        </DialogContent>
      </Dialog>
    </>
  );
}
