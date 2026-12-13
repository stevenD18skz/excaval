import type {
  Attachment,
  Client,
  Expense,
  Invoice,
  Machine,
  MaintenanceRecord,
  Member,
  MonthClosure,
  MeterReading,
  MachineDocument,
  Incident,
  Payable,
  Payment,
  PayrollEntry,
  Quote,
  Rejection,
  ReviewItem,
  Supplier,
} from "./types";

export type AppRole = "owner" | "secretary" | "accountant" | "operator";

/** Quién está conectado. El rol decide qué botones se muestran (RLS decide lo demás). */
export interface CurrentUser {
  name: string;
  role: AppRole;
  orgId: string;
  userId: string;
}

/**
 * Todo lo que las pantallas necesitan, leído del servidor en cada visita y
 * después de cada cambio (Server Action + refresh). Son los mismos tipos que
 * usaba la demo, así las pantallas de la Fase 1 casi no cambian.
 */
export interface ExcavalData {
  me: CurrentUser;
  invoices: Invoice[];
  payments: Payment[];
  expenses: Expense[];
  machines: Machine[];
  clients: Client[];
  payroll: PayrollEntry[];
  maintenanceRecords: MaintenanceRecord[];
  quotes: Quote[];
  /** Algo por pagar con saldo (incluye lo que espera aprobación). */
  payables: Payable[];
  /** Pagos hechos por la secretaria sin revisar (solo los ve el socio en su bandeja). */
  reviews: ReviewItem[];
  /** Lo que un socio no aprobó en los últimos 30 días. */
  rejections: Rejection[];
  suppliers: Supplier[];
  members: Member[];
  attachments: Attachment[];
  closures: MonthClosure[];
  readings: MeterReading[];
  documents: MachineDocument[];
  incidents: Incident[];
}

export const ROLE_LABEL: Record<AppRole, string> = {
  owner: "Socio",
  secretary: "Secretaria",
  accountant: "Contador",
  operator: "Operario",
};

/** ¿Puede anotar cobros, gastos y cambios de máquina? (el contador solo mira). */
export function canWrite(role: AppRole): boolean {
  return role === "owner" || role === "secretary";
}
