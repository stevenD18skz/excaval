/** Con espacio que no se parte: "$" nunca queda solo al final de un renglón. */
export function formatMoney(n: number): string {
  return "$\u00a0" + Math.round(n).toLocaleString("es-CO");
}

export function formatMoneyShort(n: number): string {
  return (
    "$\u00a0" +
    (n / 1e6).toLocaleString("es-CO", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }) +
    "\u00a0M"
  );
}

/** "+ $ 100" o "− $ 100"; el cero va sin signo. */
export function formatSigned(n: number): string {
  return `${n > 0 ? "+\u00a0" : n < 0 ? "−\u00a0" : ""}${formatMoney(Math.abs(n))}`;
}

/** Qué parte ya se pagó. Nunca dice 100% mientras falte un peso. */
export function paidPercent(paid: number, total: number): number {
  if (total <= 0) return 0;
  return paid >= total ? 100 : Math.min(99, Math.round((paid / total) * 100));
}
