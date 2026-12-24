import { daysBetween, formatLongDate, formatShortDate, type ISODate } from "@/lib/excaval/dates";
import { cn, plural } from "@/lib/utils";

interface Stop {
  key: "inicio" | "vence" | "hoy" | "fin";
  date: ISODate;
  label: string;
}

/**
 * La vida de una cuenta en una línea (D-053): cuándo empezó, cuándo vence y
 * dónde vamos hoy. Lo que pasó después de vencer va en rojo; cada abono, un
 * rombo sobre la línea. Va sobre negro, debajo de la cifra.
 */
export function DueTimeline({
  start,
  startLabel,
  due,
  hoy,
  closedOn,
  abonos = [],
}: {
  start: ISODate;
  startLabel: string;
  due: ISODate;
  hoy: ISODate;
  /** Cuándo se terminó de pagar: la línea acaba ahí y no hoy. */
  closedOn?: ISODate;
  abonos?: ISODate[];
}) {
  const end = closedOn ?? hoy;
  const late = daysBetween(due, end);
  const stops: Stop[] = [
    { key: "inicio" as const, date: start, label: startLabel },
    { key: "vence" as const, date: due, label: closedOn ? "Vencía" : late > 0 ? "Venció" : late === 0 ? "Vence hoy" : "Vence" },
    { key: closedOn ? ("fin" as const) : ("hoy" as const), date: end, label: closedOn ? "Pagada" : "Hoy" },
  ]
    // Vence hoy (o se pagó el mismo día): una sola parada.
    .filter((s, i, all) => !(i === 2 && s.date === all[1].date && !closedOn) && !(i === 2 && s.date === all[0].date && !closedOn))
    // Una cuenta que vence el mismo día que se anota no tiene tramo antes de vencer; pagada el mismo día, queda solo el pago.
    .filter((s) => !(s.key === "inicio" && (start === due || start === closedOn)) && !(s.key === "vence" && due === closedOn))
    .sort((a, b) => a.date.localeCompare(b.date));
  // Dos abonos del mismo día son un solo rombo; el renglón de abajo los dice todos.
  const rombos = [...new Set(abonos)].sort();
  // Si la cuenta pasa de un año a otro, "10 dic" no basta.
  const fecha = stops[0].date.slice(0, 4) === stops[stops.length - 1].date.slice(0, 4) ? formatShortDate : formatLongDate;

  const total = Math.max(1, daysBetween(stops[0].date, stops[stops.length - 1].date));
  // La parada de la mitad se corre un poco si queda pegada a una punta: así los textos no se montan.
  const at = stops.map((s, i) =>
    i === 0 ? 0 : i === stops.length - 1 ? 100 : Math.min(62, Math.max(38, (daysBetween(stops[0].date, s.date) / total) * 100))
  );
  const place = (date: ISODate) => {
    if (stops.length < 2) return 0;
    if (date >= stops[stops.length - 1].date) return 100;
    const i = Math.max(1, stops.findIndex((s) => s.date >= date));
    const [a, b] = [stops[i - 1], stops[i]];
    const span = Math.max(1, daysBetween(a.date, b.date));
    return at[i - 1] + (Math.min(span, Math.max(0, daysBetween(a.date, date))) / span) * (at[i] - at[i - 1]);
  };

  const resumen = closedOn
    ? late > 0
      ? `Se pagó ${late} día${late === 1 ? "" : "s"} después de vencer`
      : "Se pagó a tiempo"
    : late > 0
      ? `${late} día${late === 1 ? "" : "s"} de atraso`
      : late === 0
        ? "Vence hoy"
        : `Falta${late === -1 ? "" : "n"} ${-late} día${late === -1 ? "" : "s"}`;

  return (
    <div className="mt-5">
      <p className={cn("text-body font-semibold", late > 0 ? "text-chart-loss-dark" : "text-paper")}>{resumen}</p>
      <div aria-hidden className="relative mx-2 mt-3 h-4">
        {stops.slice(1).map((s, i) => {
          const from = stops[i];
          const overdue = from.date >= due && late > 0;
          const future = !closedOn && from.date >= hoy;
          return (
            <span
              key={s.key}
              className={cn("absolute top-1/2 h-1.5 -translate-y-1/2", overdue ? "bg-chart-loss-dark" : future ? "bg-ink-dim" : "bg-accent-500")}
              style={{ left: `${at[i]}%`, width: `${at[i + 1] - at[i]}%` }}
            />
          );
        })}
        {stops.map((s, i) => (
          <span
            key={s.key}
            className={cn(
              "absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full ring-4 ring-ink",
              s.key === "hoy" ? "bg-paper" : s.key === "fin" ? "bg-chart-ok-dark" : s.key === "vence" && late > 0 ? "bg-chart-loss-dark" : "bg-accent-500"
            )}
            style={{ left: `${at[i]}%` }}
          />
        ))}
        {rombos.map((d) => (
          <span
            key={d}
            className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-chart-ok-dark ring-2 ring-ink"
            style={{ left: `${place(d)}%` }}
          />
        ))}
      </div>
      <ol className="relative mt-2 flex h-11 justify-between">
        {stops.map((s, i) => (
          <li
            key={s.key}
            className={cn("text-label leading-tight text-text-on-dark", i === 0 ? "text-left" : i === stops.length - 1 ? "text-right" : "absolute -translate-x-1/2 text-center")}
            style={i > 0 && i < stops.length - 1 ? { left: `${at[i]}%` } : undefined}
          >
            <span className="block">{s.label}</span>
            <span className="tabular block font-semibold whitespace-nowrap text-paper">{fecha(s.date)}</span>
          </li>
        ))}
      </ol>
      {rombos.length > 0 ? (
        <p className="flex items-start gap-2 text-label text-text-on-dark">
          <span aria-hidden className="mx-0.5 mt-1.5 h-2.5 w-2.5 shrink-0 rotate-45 bg-chart-ok-dark" />
          <span className="tabular">
            {plural(abonos.length, "abono", "abonos")}
            {rombos.length > 4 ? `, el último el ${fecha(rombos[rombos.length - 1])}` : `: ${rombos.map(fecha).join(", ")}`}
          </span>
        </p>
      ) : null}
    </div>
  );
}
