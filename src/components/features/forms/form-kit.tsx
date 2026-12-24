"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { Camera, Check, FileText, Loader2, Plus, Search, X } from "lucide-react";
import { matches } from "@/lib/excaval/format";
import { cn } from "@/lib/utils";
import { returnFocus, trackOpener } from "./return-focus";
import { useIsDesktop } from "@/lib/use-is-desktop";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MachineGlyph, machineShape } from "@/components/icons/excaval-icon";
import { CategoryIcon } from "@/components/shared/category-icon";
import { useExcavalData } from "@/lib/excaval/data-context";
import { uploadSupport } from "@/lib/excaval/upload";
import { createParty, type UploadedSupport } from "@/lib/excaval/actions";
import { MES_CERRADO, useMonthClosed } from "@/lib/excaval/use-views";
import { addDays, formatShortDate, today, type ISODate } from "@/lib/excaval/dates";
import { formatMoney } from "@/lib/excaval/money";
import { EXPENSE_CAT_META, METHOD_LABEL, type ExpenseCat, type PaymentMethod } from "@/lib/excaval/types";

/**
 * Piezas comunes de los formularios de la Fase 3 (agy, sección 4): etiqueta
 * visible arriba, campos de 56px, montos con separador de miles y el botón
 * principal amarillo, siempre visible abajo, con el monto escrito.
 */

// ── Ventana: hoja abajo en el celular, diálogo en escritorio ─────────────

/** Ancho en escritorio: un formulario, una lista, o una ficha a dos columnas (D-053). */
export type OverlaySize = "form" | "list" | "ficha";
const WIDTH: Record<OverlaySize, string> = {
  form: "max-w-[520px] sm:max-w-[520px]",
  list: "max-w-[720px] sm:max-w-[720px]",
  ficha: "max-w-[1080px] sm:max-w-[min(1080px,calc(100%-4rem))]",
};

export function FormOverlay({
  open,
  onOpenChange,
  children,
  size = "form",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
  size?: OverlaySize;
}) {
  const isDesktop = useIsDesktop();
  useEffect(trackOpener, []);

  // "Atrás" de Android cierra la hoja en vez de salir de la pantalla (Chrome 126+).
  const closeRef = useRef(onOpenChange);
  useEffect(() => {
    closeRef.current = onOpenChange;
  });
  useEffect(() => {
    const Watcher = (window as unknown as { CloseWatcher?: new () => EventTarget & { destroy: () => void } }).CloseWatcher;
    if (!open || !Watcher) return;
    const watcher = new Watcher();
    watcher.addEventListener("close", () => closeRef.current(false));
    return () => watcher.destroy();
  }, [open]);

  // El que se desplaza es el interior: la "×" y las esquinas redondas quedan quietas.
  // Al cerrar se conserva lo último que se vio, para que la hoja no baje vacía.
  const [shown, setShown] = useState(children);
  if (open && shown !== children) setShown(children);
  // `inert`: mientras baja, un segundo toque en "Guardar" no anota lo mismo dos veces.
  const body = (
    <div inert={!open} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
      {shown}
    </div>
  );
  return (
    <>
      <Sheet open={open && isDesktop === false} onOpenChange={onOpenChange}>
        <SheetContent
          finalFocus={returnFocus}
          overlayClassName="lg:hidden"
          side="bottom"
          className="max-h-[94%] gap-0 overflow-hidden bg-paper p-0 lg:hidden"
        >
          {body}
        </SheetContent>
      </Sheet>
      <Dialog open={open && isDesktop === true} onOpenChange={onOpenChange}>
        <DialogContent
          finalFocus={returnFocus}
          overlayClassName="hidden lg:block"
          className={cn(
            "hidden max-h-[90%] w-full flex-col gap-0 overflow-hidden bg-paper p-0 ring-0 lg:flex",
            WIDTH[size]
          )}
        >
          {body}
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Título de la hoja: fijo arriba al desplazar, y nombre de la ventana para lectores de pantalla. */
export function FormHeader({ title, subtitle, leading }: { title: ReactNode; subtitle?: ReactNode; leading?: ReactNode }) {
  return (
    <div className="sticky top-0 z-10 flex items-center gap-3 border-b-4 border-accent-500 bg-ink py-4 pr-16 pl-4 text-paper">
      {leading}
      <div className="min-w-0">
        <DialogPrimitive.Title render={<h2 />} className="text-figure leading-tight font-bold">
          {title}
        </DialogPrimitive.Title>
        {subtitle ? <p className="mt-0.5 text-meta text-text-on-dark">{subtitle}</p> : null}
      </div>
    </div>
  );
}

/** `ground`: suelo gris para las hojas que son listas y no formularios. */
export function FormBody({ children, ground = false, compact = false }: { children: ReactNode; ground?: boolean; compact?: boolean }) {
  return (
    <div
      className={cn(
        "flex flex-col lg:px-6",
        ground ? "gap-6 bg-surface px-4 py-5" : "gap-5 p-4 lg:py-6",
        ground && !compact && "min-h-[50dvh]",
        compact && "pb-[max(1.25rem,env(safe-area-inset-bottom))]"
      )}
    >
      {children}
    </div>
  );
}

export function Field({
  label,
  hint,
  error,
  htmlFor,
  optional,
  children,
}: {
  label: string;
  hint?: string;
  error?: string | null;
  htmlFor?: string;
  optional?: boolean;
  children: ReactNode;
}) {
  const Label = htmlFor ? "label" : "p";
  return (
    <div role="group" aria-label={label}>
      <Label {...(htmlFor ? { htmlFor } : {})} className="block text-body font-semibold text-ink">
        {label}
        {optional ? <span className="font-normal text-text-3"> (opcional)</span> : null}
      </Label>
      <div className="mt-1.5">{children}</div>
      {error ? (
        <p role="alert" data-form-error className="mt-1.5 text-meta font-semibold text-status-maintenance-text">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-meta text-text-2">{hint}</p>
      ) : null}
    </div>
  );
}

// ── Monto ────────────────────────────────────────────────────────────────

export function MoneyInput({
  id,
  value,
  onChange,
  autoFocus,
}: {
  id: string;
  value: number;
  onChange: (value: number) => void;
  autoFocus?: boolean;
}) {
  return (
    <div className="flex min-h-14 items-center gap-1.5 rounded-md border border-border-control bg-paper px-3.5 focus-ring-within">
      <span aria-hidden className="font-heading text-figure font-semibold text-ink">
        $
      </span>
      <input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        autoFocus={autoFocus}
        value={value > 0 ? value.toLocaleString("es-CO") : ""}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, "").slice(0, 13);
          onChange(digits ? parseInt(digits, 10) : 0);
        }}
        className="tabular min-h-13 w-full bg-transparent text-right text-figure font-semibold text-ink outline-none placeholder:text-text-4"
        placeholder="0"
      />
    </div>
  );
}

/** Atajos de monto: "La mitad", "Todo el saldo". */
export function AmountShortcuts({
  remaining,
  onPick,
  order = "half-first",
}: {
  remaining: number;
  onPick: (value: number) => void;
  order?: "half-first" | "all-first";
}) {
  const half = Math.round(remaining / 2);
  const items = [
    { label: `La mitad (${formatMoney(half)})`, value: half },
    { label: `Todo el saldo (${formatMoney(remaining)})`, value: remaining },
  ];
  if (order === "all-first") items.reverse();
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {items.map((it) => (
        <Button key={it.label} type="button" variant="outline" onClick={() => onPick(it.value)}>
          {it.label}
        </Button>
      ))}
    </div>
  );
}

/** Flechas dentro de un grupo de opciones, como en cualquier lista de radios. */
function moveInGroup(e: KeyboardEvent<HTMLElement>) {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!step) return;
  const radios = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')];
  const from = radios.indexOf(document.activeElement as HTMLElement);
  if (from < 0) return;
  e.preventDefault();
  const next = radios[(from + step + radios.length) % radios.length];
  next.focus();
  next.click();
}

// ── Opciones grandes ─────────────────────────────────────────────────────

export function ChoiceGrid<T extends string>({
  label,
  options,
  value,
  onChange,
  columns = 2,
}: {
  label: string;
  options: { value: T; label: string; icon?: ReactNode }[];
  value: T | null;
  onChange: (value: T) => void;
  columns?: 2 | 3 | 4;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={moveInGroup}
      className={cn(
        "grid gap-2",
        columns === 2 ? "grid-cols-2" : columns === 3 ? "grid-cols-3" : "grid-cols-2 lg:grid-cols-4"
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active || (!options.some((x) => x.value === value) && opt === options[0]) ? 0 : -1}
            onClick={() => onChange(opt.value)}
            className={cn(
              "relative flex min-h-14 rounded-md border px-3 py-2 text-left font-semibold transition-colors duration-150",
              // Con icono: icono arriba y texto abajo, para que la palabra no se parta en 3 líneas.
              opt.icon ? "flex-col items-start gap-1.5 pr-8 text-meta" : "items-center gap-2.5 text-body",
              active ? "border-ink bg-accent-100 text-ink ring-1 ring-ink ring-inset" : "border-border-control bg-paper text-ink hover:bg-surface active:bg-surface-strong"
            )}
          >
            {opt.icon}
            <span className="min-w-0 flex-1">{opt.label}</span>
            {active ? (
              <Check
                aria-hidden
                className={cn("h-5 w-5 shrink-0", opt.icon ? "absolute top-2 right-2" : "")}
                strokeWidth={2.4}
              />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export function CategoryGrid({
  main,
  more = [],
  value,
  onChange,
}: {
  main: ExpenseCat[];
  more?: ExpenseCat[];
  value: ExpenseCat | null;
  onChange: (cat: ExpenseCat) => void;
}) {
  const [expanded, setExpanded] = useState(value !== null && more.includes(value));
  const visible = expanded ? [...main, ...more] : main;
  return (
    <div className="flex flex-col gap-2">
      <ChoiceGrid
        label="Categoría"
        value={value}
        onChange={onChange}
        options={visible.map((c) => ({
          value: c,
          label: EXPENSE_CAT_META[c].label,
          icon: <CategoryIcon kind={c} className="h-9 w-9" />,
        }))}
      />
      {more.length > 0 && !expanded ? (
        <Button type="button" variant="outline" onClick={() => setExpanded(true)}>
          Más categorías
        </Button>
      ) : null}
    </div>
  );
}

// ── Máquina ──────────────────────────────────────────────────────────────

export function MachinePicker({
  value,
  onChange,
  noneLabel = "Ninguna / general",
}: {
  value: string; // código o "—"
  onChange: (code: string) => void;
  noneLabel?: string;
}) {
  const machines = useExcavalData((d) => d.machines);
  const options = [{ code: "—", label: noneLabel, shape: null }, ...machines.map((m) => ({ code: m.code, label: m.name, shape: machineShape(m) }))];
  return (
    <div role="radiogroup" aria-label="Máquina" onKeyDown={moveInGroup} className="grid grid-cols-2 gap-2">
      {options.map((o) => {
        const active = o.code === value;
        return (
          <button
            key={o.code}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active || (!options.some((x) => x.code === value) && o === options[0]) ? 0 : -1}
            onClick={() => onChange(o.code)}
            className={cn(
              "min-h-14 min-w-0 rounded-md border px-3 py-2 text-left text-body leading-tight font-semibold transition-colors duration-150",
              o.code === "—" && "col-span-2 min-h-12",
              active ? "border-ink bg-accent-100 text-ink ring-1 ring-ink ring-inset" : "border-border-control bg-paper text-ink hover:bg-surface active:bg-surface-strong"
            )}
          >
            {o.code === "—" ? (
              o.label
            ) : (
              <span className="flex items-center gap-2.5">
                {o.shape ? <MachineGlyph shape={o.shape} className="h-7 w-11" /> : null}
                <span className="min-w-0">
                  {o.code}
                  <span className="block truncate text-label font-normal text-text-2">{o.label}</span>
                </span>
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

// ── Fechas ───────────────────────────────────────────────────────────────

export function DateShortcuts({
  id,
  value,
  onChange,
  shortcuts,
  min,
}: {
  id: string;
  value: ISODate;
  onChange: (value: ISODate) => void;
  shortcuts: { label: string; days: number }[];
  min?: ISODate;
}) {
  const hoy = today();
  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {shortcuts.map((s) => {
          const date = addDays(hoy, s.days);
          const active = date === value;
          return (
            <button
              key={s.label}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(date)}
              className={cn(
                "min-h-12 rounded-md border px-2 text-meta font-semibold transition-colors duration-150",
                active ? "border-ink bg-accent-100 text-ink ring-1 ring-ink ring-inset" : "border-border-control bg-paper text-ink hover:bg-surface active:bg-surface-strong"
              )}
            >
              {s.label}
            </button>
          );
        })}
      </div>
      <Input id={id} type="date" value={value} min={min} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

/** "Hoy · Transferencia · Cambiar": fecha y medio de pago plegados por defecto. */
export function PaymentDetailsField({
  date,
  method,
  onDate,
  onMethod,
}: {
  date: ISODate;
  method: PaymentMethod;
  onDate: (d: ISODate) => void;
  onMethod: (m: PaymentMethod) => void;
}) {
  const uid = useId();
  const closed = useMonthClosed()(date);
  const [open, setOpen] = useState(closed);
  const hoy = today();
  const dateLabel = date === hoy ? "Hoy" : formatShortDate(date);
  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex min-h-12 w-full items-center justify-between rounded-md border border-border-control px-3.5 text-left text-body text-ink hover:bg-surface"
      >
        <span>
          {dateLabel} · {METHOD_LABEL[method]}
        </span>
        <span className="text-meta font-semibold underline underline-offset-4">Cambiar</span>
      </button>
    );
  }
  return (
    <div className="flex flex-col gap-3 rounded-md border border-border-control p-3">
      <Field label="¿Qué día fue?" htmlFor={`${uid}-fecha`} error={closed ? MES_CERRADO : null}>
        <Input id={`${uid}-fecha`} type="date" value={date} max={hoy} onChange={(e) => onDate(e.target.value || hoy)} />
      </Field>
      <ChoiceGrid
        label="Medio de pago"
        columns={3}
        value={method}
        onChange={onMethod}
        options={(["transferencia", "efectivo", "otro"] as PaymentMethod[]).map((m) => ({ value: m, label: METHOD_LABEL[m] }))}
      />
    </div>
  );
}

// ── Foto del soporte ─────────────────────────────────────────────────────

export interface SupportState {
  file: UploadedSupport | null;
  uploading: boolean;
}

/**
 * Botón grande para tomar la foto (cámara trasera) o elegir de la galería/PDF.
 * Sube en cuanto se elige: cuando el usuario toca "Guardar", la foto ya está.
 */
export function SupportPicker({
  label,
  value,
  onChange,
  big = false,
}: {
  label: string;
  value: SupportState;
  onChange: (next: SupportState) => void;
  big?: boolean;
}) {
  const me = useExcavalData((d) => d.me);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const uid = useId();

  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  async function handle(fileList: FileList | null) {
    const file = fileList?.[0];
    if (!file) return;
    setError(null);
    onChange({ file: null, uploading: true });
    try {
      const uploaded = await uploadSupport(file, me.orgId);
      setPreview(file.type.startsWith("image/") ? URL.createObjectURL(file) : null);
      onChange({ file: uploaded, uploading: false });
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo subir la foto.");
      onChange({ file: null, uploading: false });
    }
  }

  if (value.uploading) {
    return (
      <div role="status" className="flex min-h-20 items-center justify-center gap-2 rounded-lg border border-dashed border-border-control text-body text-text-2">
        <Loader2 aria-hidden className="h-5 w-5 animate-spin" />
        Reduciendo y subiendo la foto…
      </div>
    );
  }

  if (value.file) {
    return (
      <div className="flex items-center gap-3 rounded-lg border border-status-working bg-status-working-bg p-3">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element -- vista previa local (blob:)
          <img src={preview} alt="" className="h-16 w-16 shrink-0 rounded-md object-cover" />
        ) : (
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-md bg-paper">
            <FileText aria-hidden className="h-7 w-7" />
          </span>
        )}
        <span className="flex-1 text-body font-semibold text-status-working-text">Foto lista</span>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setPreview(null);
            onChange({ file: null, uploading: false });
          }}
        >
          <X aria-hidden /> Quitar
        </Button>
      </div>
    );
  }

  return (
    // Cámara y galería en un solo renglón: no empujan el resto del formulario (D-053).
    <div className={big ? "flex flex-col gap-2" : "grid grid-cols-[3fr_2fr] gap-2"}>
      <label
        className={cn(
          "flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-ink bg-surface px-3 font-semibold text-ink hover:bg-surface-strong focus-ring-within",
          big ? "min-h-20 text-body" : "min-h-14 text-meta leading-tight"
        )}
      >
        <Camera aria-hidden className="h-6 w-6" strokeWidth={1.8} />
        {label}
        <input
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          onChange={(e) => {
            void handle(e.target.files);
            e.target.value = "";
          }}
        />
      </label>
      <label
        htmlFor={uid}
        className={cn(
          "flex cursor-pointer items-center justify-center gap-2 text-center text-meta leading-tight font-semibold text-ink focus-ring-within",
          big ? "min-h-12 underline underline-offset-4" : "min-h-14 rounded-lg border border-border-control bg-paper px-2 hover:bg-surface"
        )}
      >
        {big ? "Elegir de la galería o PDF" : "Galería o PDF"}
      </label>
      <input
        id={uid}
        type="file"
        accept="image/*,application/pdf"
        className="sr-only"
        onChange={(e) => {
          void handle(e.target.files);
          e.target.value = "";
        }}
      />
      {error ? (
        <p role="alert" className="col-span-full text-meta font-semibold text-status-maintenance-text">
          {error}
        </p>
      ) : null}
    </div>
  );
}

// ── Personas: buscar y "+ Nuevo" ─────────────────────────────────────────

export interface PartyOption {
  id: string;
  name: string;
  detail?: string;
}

/**
 * Selector buscable con "＋ Nuevo" al pie (agy §9). El alta abre un mini
 * formulario aquí mismo, sin perder lo ya escrito; al guardar queda elegido.
 */
export function PartyPicker({
  kind,
  options,
  value,
  onChange,
  placeholder,
}: {
  kind: "client" | "supplier";
  options: PartyOption[];
  value: PartyOption | null;
  onChange: (value: PartyOption | null) => void;
  placeholder: string;
}) {
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const uid = useId();
  const filtered = useMemo(() => options.filter((o) => matches(query, o.name, o.detail)), [options, query]);

  if (value) {
    return (
      <div className="flex min-h-14 items-center justify-between gap-2 rounded-md bg-surface px-3.5">
        <span className="text-body font-semibold text-ink">{value.name}</span>
        <Button type="button" variant="outline" onClick={() => onChange(null)}>
          Cambiar
        </Button>
      </div>
    );
  }

  if (creating) {
    return (
      <NewPartyInline
        kind={kind}
        initialName={query}
        onCancel={() => setCreating(false)}
        onCreated={(p) => {
          setCreating(false);
          onChange(p);
        }}
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-md border border-border-control">
      <div className="flex min-h-14 items-center gap-2 border-b border-divider px-3.5 focus-ring-within">
        <Search aria-hidden className="h-5 w-5 text-text-2" />
        <input
          id={uid}
          aria-label={placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          className="min-h-14 w-full bg-transparent text-field text-ink outline-none"
        />
      </div>
      <ul className="max-h-60 overflow-y-auto">
        {filtered.map((o) => (
          <li key={o.id}>
            <button
              type="button"
              onClick={() => onChange(o)}
              className="flex min-h-12 w-full flex-col justify-center border-b border-divider px-3.5 py-2 text-left hover:bg-surface"
            >
              <span className="text-body font-semibold text-ink">{o.name}</span>
              {o.detail ? <span className="text-meta text-text-2">{o.detail}</span> : null}
            </button>
          </li>
        ))}
        {filtered.length === 0 ? (
          <li className="px-3.5 py-3 text-meta text-text-2">No hay nadie con ese nombre.</li>
        ) : null}
      </ul>
      <button
        type="button"
        onClick={() => setCreating(true)}
        className="flex min-h-12 w-full items-center gap-2 bg-surface px-3.5 text-body font-semibold text-ink hover:bg-surface-strong"
      >
        <Plus aria-hidden className="h-5 w-5" strokeWidth={2.2} />
        {kind === "client" ? "Nuevo cliente" : "Nuevo proveedor"}
      </button>
    </div>
  );
}

function NewPartyInline({
  kind,
  initialName,
  onCancel,
  onCreated,
}: {
  kind: "client" | "supplier";
  initialName: string;
  onCancel: () => void;
  onCreated: (p: PartyOption) => void;
}) {
  const uid = useId();
  const [name, setName] = useState(initialName);
  const [contact, setContact] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save() {
    if (!name.trim()) {
      setError(kind === "client" ? "Escribe el nombre del cliente." : "Escribe el nombre del proveedor.");
      return;
    }
    if (phone && phone.replace(/\D/g, "").length !== 10) {
      setError("Escribe un número de 10 dígitos.");
      return;
    }
    setError(null);
    setSaving(true);
    const res = await createParty({ kind, name, phone, contact }).catch(() => ({
      ok: false as const,
      error: "Sin conexión. Revisa la señal y vuelve a intentar.",
    }));
    setSaving(false);
    if (res.ok) onCreated({ id: res.data.id, name: res.data.name });
    else setError(res.error);
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg bg-surface p-4">
      <p className="text-body font-semibold text-ink">{kind === "client" ? "Nuevo cliente" : "Nuevo proveedor"}</p>
      <Field label="Nombre o empresa" htmlFor={`${uid}-n`}>
        <Input
          id={`${uid}-n`}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={kind === "client" ? "Ej: Constructora Andina" : "Ej: Estación Texaco Rionegro"}
          autoFocus
        />
      </Field>
      {kind === "client" ? (
        <Field label="Persona de contacto" optional htmlFor={`${uid}-c`}>
          <Input id={`${uid}-c`} value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Ej: Carlos Gómez" />
        </Field>
      ) : null}
      <Field label="Teléfono / WhatsApp" optional htmlFor={`${uid}-t`}>
        <Input
          id={`${uid}-t`}
          inputMode="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Ej: 314 552 8890"
        />
      </Field>
      {error ? (
        <p role="alert" className="text-meta font-semibold text-status-maintenance-text">
          {error}
        </p>
      ) : null}
      <div className="grid grid-cols-2 gap-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
          Cancelar
        </Button>
        <Button type="button" onClick={() => void save()} disabled={saving}>
          {saving ? <Loader2 aria-hidden className="animate-spin" /> : null}
          {kind === "client" ? "Guardar cliente" : "Guardar proveedor"}
        </Button>
      </div>
    </div>
  );
}

// ── Botón principal ──────────────────────────────────────────────────────

export function SubmitBar({
  label,
  disabled,
  onClick,
  note,
  saving = false,
  secondary,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  note?: string | null;
  /** Mientras la base responde: botón bloqueado con "Guardando…" (sin doble envío). */
  saving?: boolean;
  /** Botón de menor peso debajo del principal (Cancelar). */
  secondary?: ReactNode;
}) {
  return (
    <div className="sticky bottom-0 z-10 border-t border-divider bg-paper p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      {note ? <p className="mb-2 text-meta text-text-2">{note}</p> : null}
      <Button type="button" size="lg" className="w-full" disabled={disabled || saving} onClick={onClick}>
        {saving ? <Loader2 aria-hidden className="animate-spin" /> : null}
        {saving ? "Guardando…" : label}
      </Button>
      {secondary ? <div className="mt-2">{secondary}</div> : null}
    </div>
  );
}

/** Acciones de una hoja de detalle: siempre a la vista abajo, al alcance del pulgar. */
export function ActionBar({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 flex flex-wrap gap-2 border-t border-divider bg-paper p-4 pb-[max(1rem,env(safe-area-inset-bottom))] *:min-w-[9.5rem] *:flex-1">
      {children}
    </div>
  );
}

/** Lleva la pantalla al primer error del formulario (el botón está abajo, el error puede estar arriba). */
export function scrollToFirstError() {
  requestAnimationFrame(() => {
    const error = document.querySelector("[data-form-error]");
    error?.scrollIntoView({ block: "center" });
    // El foco va al campo con el error (o a su primera opción), para corregir sin buscar.
    error?.parentElement?.querySelector<HTMLElement>("input:not([type=file]), textarea, button")?.focus({ preventScroll: true });
  });
}

/**
 * Envío de formulario: valida, lleva al primer error si falta algo y, si no,
 * muestra "Guardando…" hasta que la base responde.
 */
export function useSubmit() {
  const [saving, setSaving] = useState(false);
  const [tried, setTried] = useState(false);
  async function submit(valid: boolean, send: () => Promise<boolean>) {
    setTried(true);
    if (!valid) {
      scrollToFirstError();
      return;
    }
    setSaving(true);
    try {
      await send();
    } finally {
      setSaving(false);
    }
  }
  return { saving, tried, submit };
}
