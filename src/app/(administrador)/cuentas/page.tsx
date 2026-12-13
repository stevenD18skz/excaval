import { redirect } from "next/navigation";

/** "Cuentas" pasó a llamarse "Cobros" (D-009). Los enlaces viejos siguen sirviendo. */
export default async function CuentasPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(await searchParams)) {
    if (typeof v === "string") params.set(k, v);
  }
  const qs = params.toString();
  redirect(qs ? `/cobros?${qs}` : "/cobros");
}
