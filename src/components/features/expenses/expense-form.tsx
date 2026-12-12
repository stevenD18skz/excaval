"use client";

import { useState, useId } from "react";
import { Camera } from "lucide-react";
import { cn } from "@/lib/utils";
import { useIsDesktop } from "@/lib/use-is-desktop";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { EXPENSE_CAT_META, type ExpenseCat } from "@/lib/excaval/types";
import type { NewExpenseInput } from "@/lib/excaval/actions";
import { CategoryIcon } from "@/components/shared/category-icon";
import { formatMoney } from "@/lib/excaval/money";

// Los sueldos se pagan desde Salidas → Sueldos → "Pagar", para que quede ligado
// al operario y a la quincena (si no, se podía contar dos veces).
const CATEGORY_ORDER: ExpenseCat[] = ["REPUESTO", "REPARACION", "COMBUSTIBLE", "OTRO"];

function digitsToAmount(digits: string): number {
  return digits ? parseInt(digits, 10) : 0;
}

function formatDigits(digits: string): string {
  return digits ? digitsToAmount(digits).toLocaleString("es-CO") : "";
}

interface ExpenseFormBodyProps {
  machines: { code: string; name: string }[];
  onSubmit: (input: NewExpenseInput) => void;
}

/**
 * Se monta con `key={open}` desde ExpenseFormOverlay: cada apertura es una
 * instancia nueva, así el formulario nace siempre en el paso 1 sin useEffect.
 */
function ExpenseFormBody({ machines, onSubmit }: ExpenseFormBodyProps) {
  const uid = useId();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [cat, setCat] = useState<ExpenseCat | null>(null);
  const [amountDigits, setAmountDigits] = useState("");
  const [desc, setDesc] = useState("");
  const [machine, setMachine] = useState<string | null>(null);

  const amount = digitsToAmount(amountDigits);
  const step2Valid = amount > 0 && desc.trim().length > 2;

  function handleSelectCategory(next: ExpenseCat) {
    setCat(next);
    setStep(2);
  }

  function handleSubmit() {
    if (!cat) return;
    onSubmit({ cat, desc: desc.trim(), amount, machine: machine ?? "—", photo: false });
  }

  return (
    <div className="flex flex-col gap-0">
      <div className="border-b border-divider py-3 pr-16 pl-4">
        <span className="text-meta font-semibold text-text-2">
          Anotar gasto · paso {step} de 3
        </span>
        <div aria-hidden className="mt-2 flex gap-1">
          {[1, 2, 3].map((s) => (
            <span key={s} className={cn("h-1.5 flex-1", s <= step ? "bg-accent-500" : "bg-divider")} />
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-4 overflow-y-auto p-4">
        {step === 1 ? (
          <div>
            <h2 className="font-heading text-figure font-bold text-ink">¿En qué se gastó?</h2>
            <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
              {CATEGORY_ORDER.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => handleSelectCategory(c)}
                  className="flex min-h-24 flex-col items-start justify-between gap-2 border border-border-control p-3 text-left hover:bg-surface"
                >
                  <CategoryIcon kind={c} />
                  <span className="text-body font-semibold text-ink">{EXPENSE_CAT_META[c].label}</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {step === 2 && cat ? (
          <div>
            <h2 className="font-heading text-figure font-bold text-ink">¿Cuánto y de qué?</h2>
            <p className="mt-1 text-meta text-text-2">{EXPENSE_CAT_META[cat].label}</p>

            <div className="mt-4 flex flex-col gap-4 lg:grid lg:grid-cols-2">
              <div>
                <label htmlFor={`${uid}-monto`} className="text-meta font-semibold text-ink">
                  Valor
                </label>
                <div className="mt-1.5 flex min-h-14 items-center gap-1.5 border border-border-control bg-paper px-3.5 focus-ring-within">
                  <span aria-hidden className="font-heading text-figure font-bold text-ink">$</span>
                  <input
                    id={`${uid}-monto`}
                    inputMode="numeric"
                    autoFocus
                    value={formatDigits(amountDigits)}
                    onChange={(e) => setAmountDigits(e.target.value.replace(/\D/g, ""))}
                    className="tabular w-full bg-transparent text-right font-heading text-figure font-bold text-ink outline-none"
                    placeholder="0"
                  />
                </div>
              </div>

              <div>
                <label htmlFor={`${uid}-desc`} className="text-meta font-semibold text-ink">
                  ¿Qué se compró o pagó?
                </label>
                <Input
                  id={`${uid}-desc`}
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  placeholder="Ej: cambio de filtros hidráulicos"
                  className="mt-1.5"
                />
              </div>

              <fieldset className="lg:col-span-2">
                <legend className="text-meta font-semibold text-ink">
                  ¿Para qué máquina? <span className="font-normal text-text-3">(opcional)</span>
                </legend>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {machines.map(({ code, name }) => {
                    const active = machine === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setMachine(active ? null : code)}
                        className={cn(
                          "flex min-h-12 flex-col items-start justify-center border px-3 py-1 text-left",
                          active
                            ? "border-ink bg-ink text-paper"
                            : "border-border-control bg-paper text-ink hover:bg-surface"
                        )}
                      >
                        <span className="text-meta font-semibold">{name}</span>
                        <span className={cn("text-label", active ? "text-accent-500" : "text-text-3")}>
                          {code}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            </div>

            {!step2Valid ? (
              <p className="mt-3 text-meta text-text-2">Escribe el valor y qué se compró para seguir.</p>
            ) : null}
          </div>
        ) : null}

        {step === 3 && cat ? (
          <div>
            <h2 className="font-heading text-figure font-bold text-ink">Revisa antes de guardar</h2>

            <div className="mt-4 flex flex-col gap-3 lg:grid lg:grid-cols-2 lg:gap-4">
              <div className="border border-ink bg-surface p-4">
                <dl className="flex flex-col gap-2 text-meta">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-text-2">Tipo</dt>
                    <dd className="font-semibold text-ink">{EXPENSE_CAT_META[cat].label}</dd>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <dt className="text-text-2">Qué</dt>
                    <dd className="text-right font-semibold text-ink">{desc}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-text-2">Máquina</dt>
                    <dd className="text-right font-semibold text-ink">
                      {machine
                        ? `${machines.find((m) => m.code === machine)?.name ?? machine} (${machine})`
                        : "Ninguna"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t border-divider pt-2">
                    <dt className="text-text-2">Valor</dt>
                    <dd className="tabular font-heading text-figure font-bold text-ink">
                      {formatMoney(amount)}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* La foto real llega con Supabase Storage (ROADMAP Fase 2, D-017). */}
              <div className="flex items-center gap-3 border border-dashed border-border-control bg-surface p-3">
                <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center border border-border-control bg-paper">
                  <Camera className="h-6 w-6 text-ink" strokeWidth={1.8} />
                </span>
                <span>
                  <span className="block text-body font-semibold text-ink">Foto del recibo: próximamente</span>
                  <span className="mt-0.5 block text-meta text-text-2">
                    Por ahora guarda el papel. El gasto queda marcado sin foto.
                  </span>
                </span>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {step >= 2 ? (
        <div className="flex gap-2 border-t border-divider p-4">
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="min-w-28"
            onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
          >
            Atrás
          </Button>
          {step === 2 ? (
            <Button
              type="button"
              size="lg"
              disabled={!step2Valid}
              className="flex-1"
              onClick={() => step2Valid && setStep(3)}
            >
              Continuar
            </Button>
          ) : (
            <Button type="button" size="lg" className="flex-1" onClick={handleSubmit}>
              Guardar gasto
            </Button>
          )}
        </div>
      ) : null}
    </div>
  );
}

interface ExpenseFormOverlayProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  machines: { code: string; name: string }[];
  onSubmit: (input: NewExpenseInput) => void;
}

/** Formulario guiado de 3 pasos para anotar un gasto. Sheet en móvil, Dialog en escritorio. */
export function ExpenseFormOverlay({
  open,
  onOpenChange,
  machines,
  onSubmit,
}: ExpenseFormOverlayProps) {
  const isDesktop = useIsDesktop();
  return (
    <>
      <Sheet open={open && isDesktop === false} onOpenChange={onOpenChange}>
        <SheetContent
            overlayClassName="lg:hidden"
          side="bottom"
          className="max-h-[94%] gap-0 rounded-none border-t-[3px] border-accent-500 bg-paper p-0 shadow-none lg:hidden"
        >
          <ExpenseFormBody key={String(open)} machines={machines} onSubmit={onSubmit} />
        </SheetContent>
      </Sheet>

      <Dialog open={open && isDesktop === true} onOpenChange={onOpenChange}>
        <DialogContent overlayClassName="hidden lg:block" className="hidden max-h-[88%] w-full max-w-[560px] gap-0 overflow-y-auto rounded-none border border-ink border-t-[3px] border-t-accent-500 bg-paper p-0 shadow-[0_24px_60px_rgba(20,20,20,.35)] ring-0 sm:max-w-[560px] lg:block">
          <ExpenseFormBody key={String(open)} machines={machines} onSubmit={onSubmit} />
        </DialogContent>
      </Dialog>
    </>
  );
}
