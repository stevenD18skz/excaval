import type { ISODate, PayrollPeriod } from "./dates";

export type MachineStatus = "WORKING" | "AVAILABLE" | "MAINTENANCE";
export type InvoiceStatus = "PAID" | "PENDING" | "PARTIAL";
export type ExpenseCat =
  | "REPUESTO"
  | "REPARACION"
  | "COMBUSTIBLE"
  | "OTRO"
  | "SUELDO"
  | "PARQUEADERO"
  | "CUOTA_CREDITO"
  | "SEGURO_SOAT"
  | "ARRIENDO"
  | "SERVICIOS"
  | "IMPUESTO";

/** Categorías de "Anotar gasto": las 4 de siempre primero, el resto en "Más categorías". */
export const EXPENSE_CATS_MAIN: ExpenseCat[] = ["COMBUSTIBLE", "REPUESTO", "REPARACION", "OTRO"];
export const EXPENSE_CATS_MORE: ExpenseCat[] = [
  "PARQUEADERO",
  "CUOTA_CREDITO",
  "SEGURO_SOAT",
  "ARRIENDO",
  "SERVICIOS",
  "IMPUESTO",
];
/** Categorías de "Algo por pagar" (D-022): primero lo que se repite. */
export const PAYABLE_CATS: ExpenseCat[] = [
  "PARQUEADERO",
  "CUOTA_CREDITO",
  "SEGURO_SOAT",
  "ARRIENDO",
  "SERVICIOS",
  "IMPUESTO",
  "REPUESTO",
  "REPARACION",
  "COMBUSTIBLE",
  "OTRO",
];

export type PaymentMethod = "transferencia" | "efectivo" | "otro";
export type Frequency = "biweekly" | "monthly" | "yearly";

/**
 * Factura (lo que un cliente nos debe). Solo guarda datos de origen: el estado,
 * el saldo y la mora se calculan a partir de los abonos (ver InvoiceView y
 * DECISIONES D-004). Nunca se marca "pagada" sin un Payment que lo respalde.
 */
export interface Invoice {
  id: string; // identificador interno (uuid en la base)
  reference: string; // 'FAC-0182' — número del papel, el que se muestra
  clientId: string;
  machineCode: string; // código de la máquina que generó el servicio, o '—'
  concept: string; // 'Alquiler excavadora EX-01 · 240 h · Vía Rionegro–La Ceja'
  amount: number; // COP, entero
  issuedOn: ISODate;
  dueOn: ISODate;
  photo: boolean; // ¿tiene foto de factura adjunta?
  /** Veces que se abrió WhatsApp para cobrarla, la más reciente primero (D-015). */
  contacts?: CollectionContact[];
}

export interface CollectionContact {
  at: string; // timestamptz
  by: string; // nombre
  byMe: boolean;
}

/** Mes cerrado (o reabierto) por un socio. */
export interface MonthClosure {
  month: string; // '2026-11'
  closedBy: string;
  closedAt: string;
  reopenedBy: string | null;
  reopenedAt: string | null;
  reopenReason: string | null;
}

/** Factura con todo lo derivado de sus abonos y de la fecha de hoy. */
export interface InvoiceView extends Invoice {
  status: InvoiceStatus;
  paidAmount: number;
  /** Lo que falta por cobrar (0 si está pagada). */
  remaining: number;
  /** Vencida: tiene saldo y la fecha de vencimiento ya pasó. */
  overdue: boolean;
  /** Fecha del último abono, si está pagada. */
  paidOn?: ISODate;
  /** `12 jul 2026` */
  dateLabel: string;
  /** "Venció hace 12 días" · "Vence el viernes 28 jul (en 3 días)" · "Pagada el 15 jul" */
  dueLabel: string;
}

/** Un abono parcial contra una factura — a veces el cliente paga por partes. */
export interface Payment {
  id: string; // 'ABO-0001'
  invoiceId: string;
  amount: number;
  date: ISODate;
  note?: string;
}

/**
 * Plata que salió: un pago (movimiento) contra algo por pagar. Base caja: la
 * fecha es la del pago, no la de la cuenta (D-005).
 */
export interface Expense {
  id: string; // id del movimiento (pago)
  obligationId: string;
  cat: ExpenseCat;
  desc: string;
  amount: number;
  date: ISODate;
  machine: string; // código de máquina o '—'
  photo: boolean;
  /** Si es el sueldo de un operario: a quién y de qué quincena. */
  payrollId?: string;
  payrollPeriod?: PayrollPeriod;
  /** Pagado por la secretaria y aún sin revisar por un socio (D-014). */
  needsReview?: boolean;
  /** Quién lo anotó (nombre corto). */
  recordedBy?: string;
  /** Proveedor o tercero, si se sabe. */
  partyId?: string | null;
  partyName?: string;
  /** La serie a la que pertenece, si es una cuota de algo que se repite. */
  recurrenceId?: string | null;
}

/** Algo por pagar que todavía tiene saldo (cuota, factura de proveedor, SOAT…). */
export interface Payable {
  id: string;
  partyId: string | null;
  partyName: string;
  cat: ExpenseCat;
  concept: string;
  machineCode: string; // '—' si no aplica
  amount: number;
  paid: number;
  remaining: number;
  issuedOn: ISODate;
  dueOn: ISODate;
  reference: string | null;
  photo: boolean;
  frequency: Frequency | null;
  recurrenceId: string | null;
  /** Anotado por la secretaria y todavía sin aprobar (D-014). */
  awaitingApproval: boolean;
  createdBy: string; // nombre
  createdByMe: boolean;
  approvedBy: string | null;
}

/** Pago ya hecho por la secretaria que un socio debe revisar (D-014). */
export interface ReviewItem {
  settlementId: string;
  obligationId: string;
  cat: ExpenseCat;
  concept: string;
  partyName: string;
  amount: number;
  date: ISODate;
  recordedBy: string;
  photo: boolean;
}

/** Algo por pagar que un socio no aprobó: la secretaria ve el motivo. */
export interface Rejection {
  id: string;
  cat: ExpenseCat;
  concept: string;
  partyId: string | null;
  partyName: string;
  machineCode: string;
  amount: number;
  dueOn: ISODate;
  reason: string;
  rejectedBy: string;
  rejectedAt: string;
  frequency: Frequency | null;
}

/** Proveedor u otro tercero a quien se le paga. */
export interface Supplier {
  id: string;
  name: string;
  phone: string;
}

/** Usuario de la empresa (para el menú de perfil del socio). */
export interface Member {
  name: string;
  role: "owner" | "secretary" | "accountant" | "operator";
  active: boolean;
}

/** Soporte (foto o PDF) guardado en el Storage privado. */
export interface Attachment {
  id: string;
  obligationId: string;
  mime: string;
}

export interface MachineSpec {
  label: string; // 'Potencia'
  value: string; // '121 HP'
}

export interface Machine {
  code: string; // 'EX-01'  ← placa, es el identificador visible
  name: string; // 'Excavadora CAT 320D'
  type: string; // 'Excavadora de orugas'
  status: MachineStatus;
  location: string; // 'Vía Rionegro–La Ceja · K12+400'
  client: string; // cliente/proyecto asignado, o 'Sin asignar'
  hours: string; // '14.820 h' (horómetro) o '186.400 km' para volquetas
  /** Última lectura y su unidad (Fase 5). Opcional en la semilla de la portada. */
  meterReading?: number | null;
  meterUnit?: "h" | "km";
  since: string; // 'desde 12 mar'
  updated: string; // 'Hoy 06:40 · operario J. Muñoz'
  photo: string; // URL o data URL de la foto de la máquina
  /** Ficha técnica — se muestra en Rendimiento (admin) y en el catálogo público. */
  specs: MachineSpec[];
  /** Bajada de marketing para el catálogo público. */
  publicDescription: string;
  /** Tarifa de referencia sugerida para el simulador de cotización. */
  suggestedRate: number;
}

export type MaintenanceStatus = "EN_CURSO" | "FINALIZADO";

/** Registro de una parada de mantenimiento — separado del Expense para llevar días y estado. */
export interface MaintenanceRecord {
  id: string; // 'MNT-0001'
  machineCode: string;
  reason: string; // 'Cambio de orugas'
  startDate: ISODate;
  estimatedDays: number;
  cost: number;
  hasInvoice: boolean;
  status: MaintenanceStatus;
  /** Id del Expense (REPARACION) generado automáticamente por este mantenimiento, si tuvo costo. */
  expenseId?: string;
}

/** Simulación de presupuesto para un cliente — historial del simulador. */
export interface Quote {
  id: string; // 'COT-0001'
  machineCode: string;
  clientName: string;
  hours: number;
  ratePerHour: number;
  total: number;
  date: ISODate;
}

export interface Client {
  id: string;
  name: string;
  contact: string;
  phone: string; // '314 552 8890'
  services: number;
}

/** Operario en nómina. Si ya se le pagó la quincena se deduce de los Expense SUELDO. */
export interface PayrollEntry {
  id: string;
  name: string;
  role: string; // 'Operario excavadora EX-01'
  amount: number; // sueldo por quincena
}

export const EXPENSE_CAT_META: Record<ExpenseCat, { label: string }> = {
  REPUESTO: { label: "Repuestos" },
  REPARACION: { label: "Reparaciones" },
  // D-012: "ACPM" solo no lo reconoce la secretaria nueva.
  COMBUSTIBLE: { label: "Combustible (ACPM)" },
  OTRO: { label: "Otros gastos" },
  SUELDO: { label: "Sueldos" },
  PARQUEADERO: { label: "Parqueadero" },
  CUOTA_CREDITO: { label: "Cuota de crédito / leasing" },
  SEGURO_SOAT: { label: "SOAT / seguro" },
  ARRIENDO: { label: "Arriendo" },
  SERVICIOS: { label: "Servicios" },
  IMPUESTO: { label: "Impuestos" },
};

export const FREQUENCY_LABEL: Record<Frequency, string> = {
  biweekly: "Cada quincena",
  monthly: "Cada mes",
  yearly: "Cada año",
};

export const METHOD_LABEL: Record<PaymentMethod, string> = {
  transferencia: "Transferencia",
  efectivo: "Efectivo",
  otro: "Otro",
};

/** Lectura del horómetro (h) o del kilometraje (km) de una máquina. */
export interface MeterReading {
  machineCode: string;
  reading: number;
  date: ISODate;
  by: string;
}

export type DocumentKind = "SOAT" | "TECNOMECANICA" | "POLIZA" | "OTRO";

export const DOCUMENT_KIND_LABEL: Record<DocumentKind, string> = {
  SOAT: "SOAT",
  TECNOMECANICA: "Técnico-mecánica",
  POLIZA: "Póliza todo riesgo",
  OTRO: "Otro",
};

/** Documento de una máquina con vencimiento (SOAT, técnico-mecánica, póliza…). */
export interface MachineDocument {
  id: string;
  machineCode: string;
  kind: DocumentKind;
  name: string; // "SOAT" o el nombre escrito si es "Otro"
  label: string | null;
  expiresOn: ISODate;
  hasFile: boolean;
  /** El archivo es un PDF (no se puede mostrar en miniatura). */
  isPdf: boolean;
  replaced: boolean;
}

export type IncidentKind = "DANO" | "FALLA" | "ACCIDENTE" | "OTRO";

export const INCIDENT_LABEL: Record<IncidentKind, string> = {
  DANO: "Daño",
  FALLA: "Falla",
  ACCIDENTE: "Accidente",
  OTRO: "Novedad",
};

/** Novedad que reporta un operario (o la oficina) sobre una máquina. */
export interface Incident {
  id: string;
  machineCode: string;
  kind: IncidentKind;
  description: string;
  at: string;
  by: string;
  stopped: boolean;
  resolved: boolean;
  hasPhoto: boolean;
}
