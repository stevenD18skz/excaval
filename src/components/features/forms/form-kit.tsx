"use client";

import { useId, useMemo, useState, type ReactNode } from "react";
import { Camera, Check, FileText, Loader2, Plus, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useIsDesktop } from "@/lib/use-is-desktop";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
 * principal amarillo con el monto escrito.
 */

// ── Ventana: hoja abajo en el celular, diálogo en escritorio ─────────────

export function FormOverlay({
  open,
  onOpenChange,
  children,
  wide = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const isDesktop = useIsDesktop();
  return (
    <>
      <Sheet open={open && isDesktop === false} onOpenChange={onOpenChange}>
        <SheetContent
          overlayClassName="lg:hidden"
          side="bottom"
          className="max-h-[94%] gap-0 overflow-y-auto rounded-none border-t-[3px] border-accent-500 bg-paper p-0 shadow-none lg:hidden"
        >
          {children}
        </SheetContent>
      </Sheet>
      <Dialog open={open && isDesktop === true} onOpenChange={onOpenChange}>
        <DialogContent
          overlayClassName="hidden lg:block"
          className={cn(
            "hidden max-h-[90%] w-full gap-0 overflow-y-auto rounded-none border border-ink border-t-[3px] border-t-accent-500 bg-paper p-0 shadow-[0_24px_60px_rgba(20,20,20,.35)] ring-0 lg:block",
            wide ? "max-w-[640px] sm:max-w-[640px]" : "max-w-[520px] sm:max-w-[520px]"
          )}
        >
          {children}
        </DialogContent>
      </Dialog>
    </>
  );
}

export function FormHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="border-b border-divider py-4 pr-16 pl-4">
      <h2 className="font-heading text-figure font-bold text-ink">{title}</h2>
      {subtitle ? <p className="mt-1 text-meta text-text-2">{subtitle}</p> : null}
    </div>
  );
}

export function FormBody({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-5 p-4">{children}</div>;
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
  return (
    <div>
      <label htmlFor={htmlFor} className="text-meta font-semibold text-ink">
        {label}
        {optional ? <span className="font-normal text-text-3"> (opcional)</span> : null}
      </label>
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
    <div className="flex min-h-14 items-center gap-1.5 border border-border-control bg-paper px-3.5 focus-ring-within">
      <span aria-hidden className="font-heading text-figure font-bold text-ink">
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
        className="tabular w-full bg-transparent text-right font-heading text-figure font-bold text-ink outline-none"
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
      className={cn(
        "grid gap-2",
        columns === 2 ? "grid-cols-2" : columns === 3 ? "grid-cols-1 sm:grid-cols-3" : "grid-cols-2 lg:grid-cols-4"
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
            onClick={() => onChange(opt.value)}
            className={cn(
              "relative flex min-h-14 border px-3 py-2 text-left font-semibold",
              // Con icono: icono arriba y texto abajo, para que la palabra no se parta en 3 líneas.
              opt.icon ? "flex-col items-start gap-1.5 pr-8 text-meta" : "items-center gap-2.5 text-body",
              active ? "border-ink bg-accent-100 text-ink ring-2 ring-ink ring-inset" : "border-border-control bg-paper text-ink hover:bg-surface"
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
  const options = [{ code: "—", label: noneLabel }, ...machines.map((m) => ({ code: m.code, label: `${m.name} · ${m.code}` }))];
  return (
    <div role="radiogroup" aria-label="Máquina" className="flex flex-wrap gap-2">
      {options.map((o) => {
        const active = o.code === value;
        return (
          <button
            key={o.code}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.code)}
            className={cn(
              "min-h-12 border px-3 py-2 text-left text-meta font-semibold",
              active ? "border-ink bg-ink text-paper" : "border-border-control bg-paper text-ink hover:bg-surface"
            )}
          >
            {o.label}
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
                "min-h-12 border px-2 text-meta font-semibold",
                active ? "border-ink bg-ink text-paper" : "border-border-control bg-paper text-ink hover:bg-surface"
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
        className="flex min-h-12 w-full items-center justify-between border border-border-control px-3.5 text-left text-body text-ink hover:bg-surface"
      >
        <span>
          {dateLabel} · {METHOD_LABEL[method]}
        </span>
        <span className="text-meta font-semibold underline underline-offset-4">Cambiar</span>
      </button>
    );
  }
  return (
    <div className="flex flex-col gap-3 border border-border-control p-3">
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
      <div role="status" className="flex min-h-20 items-center justify-center gap-2 border-2 border-dashed border-border-control text-body text-text-2">
        <Loader2 aria-hidden className="h-5 w-5 animate-spin" />
        Reduciendo y subiendo la foto…
      </div>
    );
  }

  if (value.file) {
    return (
      <div className="flex items-center gap-3 border border-status-working bg-status-working-bg p-3">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element -- vista previa local (blob:)
          <img src={preview} alt="" className="h-16 w-16 shrink-0 border border-ink object-cover" />
        ) : (
          <span className="flex h-16 w-16 shrink-0 items-center justify-center border border-ink bg-paper">
            <FileText aria-hidden className="h-7 w-7" />
          </span>
        )}
        <span className="flex-1 text-body font-semibold text-status-working-text">Soporte cargado</span>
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
    <div className="flex flex-col gap-2">
      <label
        className={cn(
          "flex cursor-pointer items-center justify-center gap-2 border-2 border-dashed border-ink bg-surface px-4 text-body font-semibold text-ink hover:bg-accent-100 focus-ring-within",
          big ? "min-h-20" : "min-h-14"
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
        className="flex min-h-12 cursor-pointer items-center justify-center text-meta font-semibold text-ink underline underline-offset-4 focus-ring-within"
      >
        Elegir de la galería o PDF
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
        <p role="alert" className="text-meta font-semibold text-status-maintenance-text">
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
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? options.filter((o) => o.name.toLowerCase().includes(q)) : options;
  }, [options, query]);

  if (value) {
    return (
      <div className="flex min-h-14 items-center justify-between gap-2 border border-ink bg-accent-100 px-3.5">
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
    <div className="border border-border-control">
      <div className="flex min-h-14 items-center gap-2 border-b border-divider px-3.5 focus-ring-within">
        <Search aria-hidden className="h-5 w-5 text-text-2" />
        <input
          id={uid}
          aria-label={placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          className="w-full bg-transparent text-field text-ink outline-none"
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
        className="flex min-h-12 w-full items-center gap-2 bg-surface px-3.5 text-body font-semibold text-ink hover:bg-accent-100"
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
    <div className="flex flex-col gap-3 border-2 border-ink p-3">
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
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  note?: string | null;
  /** Mientras la base responde: botón bloqueado con "Guardando…" (sin doble envío). */
  saving?: boolean;
}) {
  return (
    <div className="sticky bottom-0 border-t border-divider bg-paper p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      {note ? <p className="mb-2 text-meta text-text-2">{note}</p> : null}
      <Button type="button" size="lg" className="w-full" disabled={disabled || saving} onClick={onClick}>
        {saving ? <Loader2 aria-hidden className="animate-spin" /> : null}
        {saving ? "Guardando…" : label}
      </Button>
    </div>
  );
}

/** Lleva la pantalla al primer error del formulario (el botón está abajo, el error puede estar arriba). */
export function scrollToFirstError() {
  requestAnimationFrame(() => {
    document.querySelector("[data-form-error]")?.scrollIntoView({ block: "center", behavior: "smooth" });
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
