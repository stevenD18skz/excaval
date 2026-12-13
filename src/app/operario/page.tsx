import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { verifySession } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import { OperarioView, type OperatorHome } from "./operario-view";

export const metadata: Metadata = {
  title: "Mi máquina · EXCAVAL",
  robots: { index: false, follow: false },
};

/** Pantalla única del operario (agy Fase 5 §3, D-038): su máquina y nada de plata. */
export default async function OperarioPage() {
  const member = await verifySession();
  if (member.role !== "operator") redirect("/dashboard");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("operator_home");
  if (error) throw new Error("No se pudieron cargar los datos de tu máquina.");
  return <OperarioView me={{ name: member.name, orgId: member.orgId, userId: member.userId }} home={data as unknown as OperatorHome} />;
}
