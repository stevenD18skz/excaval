"use client";

import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

/** ‹ Diciembre 2026 ›: el mismo control para el mes de los gastos, la quincena y el resumen. */
export function MonthStepper({
  label,
  prevLabel,
  nextLabel,
  onPrev,
  onNext,
  nextDisabled,
}: {
  label: ReactNode;
  prevLabel: string;
  nextLabel: string;
  onPrev: () => void;
  onNext: () => void;
  nextDisabled: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg bg-paper p-1 shadow-card print:hidden">
      <Button type="button" variant="ghost" size="icon" aria-label={prevLabel} onClick={onPrev}>
        <ChevronLeft aria-hidden className="size-6" />
      </Button>
      <span aria-live="polite" className="flex flex-wrap items-center justify-center gap-2 text-center text-body font-semibold text-ink">
        {label}
      </span>
      <Button type="button" variant="ghost" size="icon" aria-label={nextLabel} disabled={nextDisabled} onClick={onNext}>
        <ChevronRight aria-hidden className="size-6" />
      </Button>
    </div>
  );
}
