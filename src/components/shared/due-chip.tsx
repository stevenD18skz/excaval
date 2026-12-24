import { CalendarDays } from "lucide-react";
import { addDays, dueShort, type ISODate } from "@/lib/excaval/dates";
import { Chip } from "./item-card";
import { StatusBadge } from "./status-badge";

/** Cuándo vence: rojo si ya pasó, ámbar si es esta semana, neutro si falta. Siempre con icono y palabras. */
export function DueChip({ dueOn, hoy }: { dueOn: ISODate; hoy: ISODate }) {
  const text = dueShort(dueOn, hoy);
  if (dueOn < hoy) return <StatusBadge tone="maintenance">{text}</StatusBadge>;
  if (dueOn <= addDays(hoy, 7)) return <StatusBadge tone="available">{text}</StatusBadge>;
  return <Chip icon={<CalendarDays aria-hidden />}>{text}</Chip>;
}
