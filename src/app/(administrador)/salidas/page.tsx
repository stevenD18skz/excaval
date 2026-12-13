import { redirect } from "next/navigation";

/** "Salidas" pasó a llamarse "Pagos" (D-009). */
export default function SalidasPage() {
  redirect("/pagos?tab=gastos");
}
