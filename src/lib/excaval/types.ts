import type { ISODate, PayrollPeriod } from "./dates";

export type MachineStatus = "WORKING" | "AVAILABLE" | "MAINTENANCE";
export type InvoiceStatus = "PAID" | "PENDING" | "PARTIAL";
export type ExpenseCat =
  | "REPUESTO"
  | "REPARACION"
  | "COMBUSTIBLE"
  | "OTRO"
  | "SUELDO";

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

export interface Expense {
  id: string;
  cat: ExpenseCat;
  desc: string;
  amount: number;
  date: ISODate;
  machine: string; // código de máquina o '—'
  photo: boolean;
  /** Si es el sueldo de un operario: a quién y de qué quincena. */
  payrollId?: string;
  payrollPeriod?: PayrollPeriod;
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

export const EXPENSE_CAT_META: Record<
  ExpenseCat,
  { code: string; label: string }
> = {
  REPUESTO: { code: "REP", label: "Repuestos" },
  REPARACION: { code: "REPÁ", label: "Reparaciones" },
  COMBUSTIBLE: { code: "CMB", label: "Combustible" },
  OTRO: { code: "OTR", label: "Otros gastos" },
  SUELDO: { code: "SUE", label: "Sueldos" },
};
