import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

// Los tamaños de letra propios (globals.css, DISENO §3). Sin esto, twMerge cree
// que `text-label` es un color y lo borra al juntarlo con `text-ink`.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["hero", "title", "figure", "section", "body", "field", "meta", "label", "nav"],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** `plural(1, "factura", "facturas")` → "1 factura". */
export function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}
