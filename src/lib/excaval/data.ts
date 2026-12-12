import type {
  Client,
  Expense,
  Invoice,
  Machine,
  MaintenanceRecord,
  Payment,
  PayrollEntry,
  Quote,
} from "./types";

export type AppRole = "owner" | "secretary" | "accountant";

/** Quién está conectado. El rol decide qué botones se muestran (RLS decide lo demás). */
export interface CurrentUser {
  name: string;
  role: AppRole;
  orgId: string;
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
}

export const ROLE_LABEL: Record<AppRole, string> = {
  owner: "Socio",
  secretary: "Secretaria",
  accountant: "Contador",
};

/** ¿Puede anotar cobros, gastos y cambios de máquina? (el contador solo mira). */
export function canWrite(role: AppRole): boolean {
  return role === "owner" || role === "secretary";
}
