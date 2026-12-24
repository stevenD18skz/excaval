import { daysBetween, formatShortDate, type ISODate } from "./dates";
import type { Expense, Payable } from "./types";

/** Cuántos días de diferencia se miran para sospechar que un pago se anotó dos veces. */
const DIAS = 7;

export interface Parecido {
  kind: "por-pagar" | "pagado";
  /** Id de la cuenta o del pago, para abrir su ficha. */
  id: string;
  obligationId: string;
  date: ISODate;
  by?: string;
  photo: boolean;
}

/**
 * Pagos que podrían ser el mismo anotado dos veces (D-053): igual valor,
 * categoría y máquina, con pocos días de diferencia. Solo avisa: dos tanqueos
 * iguales pueden ser de verdad. Las cuotas de lo que se repite no cuentan.
 */
export function findParecidos(p: Payable, payables: Payable[], expenses: Expense[]): Parecido[] {
  const cerca = (date: ISODate) => Math.abs(daysBetween(p.issuedOn, date)) <= DIAS;
  // Otro proveedor o una cuota de la misma serie no es un repetido.
  const sospechosa = (o: Pick<Expense, "partyId" | "recurrenceId">) =>
    (!p.partyId || !o.partyId || p.partyId === o.partyId) && !(p.recurrenceId && p.recurrenceId === o.recurrenceId);
  return [
    ...payables
      .filter(
        (o) =>
          o.id !== p.id &&
          o.amount === p.amount &&
          o.cat === p.cat &&
          o.machineCode === p.machineCode &&
          sospechosa(o) &&
          cerca(o.issuedOn)
      )
      .map((o) => ({ kind: "por-pagar" as const, id: o.id, obligationId: o.id, date: o.issuedOn, by: o.createdBy, photo: o.photo })),
    ...expenses
      .filter((e) => e.obligationId !== p.id && e.amount === p.amount && e.cat === p.cat && e.machine === p.machineCode && sospechosa(e) && cerca(e.date))
      .map((e) => ({ kind: "pagado" as const, id: e.id, obligationId: e.obligationId, date: e.date, by: e.recordedBy, photo: e.photo })),
  ];
}

export function parecidoTexto(x: Parecido): string {
  return `${x.kind === "pagado" ? "Ya se pagó uno igual" : "Hay otro igual por pagar"}, del ${formatShortDate(x.date)}${x.by ? `, anotado por ${x.by}` : ""}.`;
}
