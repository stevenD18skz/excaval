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
    <div className="band print:hidden">
      <div className="flex items-center justify-between gap-2 rounded-lg ring-1 ring-ink-line ring-inset">
      <Button type="button" variant="ghost" size="icon" className="text-paper hover:bg-ink-soft active:bg-ink-line" aria-label={prevLabel} onClick={onPrev}>
        <ChevronLeft aria-hidden className="size-6" />
      </Button>
      <span aria-live="polite" className="flex flex-wrap items-center justify-center gap-2 text-center font-heading text-section leading-tight font-semibold text-paper">
        {label}
      </span>
      <Button type="button" variant="ghost" size="icon" className="text-paper hover:bg-ink-soft active:bg-ink-line" aria-label={nextLabel} disabled={nextDisabled} onClick={onNext}>
        <ChevronRight aria-hidden className="size-6" />
      </Button>
      </div>
    </div>
  );
}
