import { getMember } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/excaval/format";

/**
 * Un recibo, factura, papel o foto de novedad para verlo dentro de su ficha
 * (D-053): lleva a un enlace temporal del Storage privado. Se lee con la sesión
 * de quien lo pide (RLS), así que nadie ve archivos de otra empresa.
 */

const TABLA = {
  soporte: "attachments",
  documento: "machine_documents",
  novedad: "machine_incidents",
} as const;

export async function GET(_request: Request, ctx: { params: Promise<{ tipo: string; id: string }> }) {
  const { tipo, id } = await ctx.params;
  const tabla = Object.hasOwn(TABLA, tipo) ? TABLA[tipo as keyof typeof TABLA] : null;
  if (!tabla || !isUuid(id)) return new Response("No encontramos ese archivo.", { status: 404 });

  const member = await getMember();
  if (member === null || member === "sin-empresa") return new Response("Tu sesión se cerró. Vuelve a entrar.", { status: 401 });

  const supabase = await createClient();
  const { data } = await supabase.from(tabla).select("object_key").eq("id", id).eq("org_id", member.orgId).maybeSingle();
  if (!data?.object_key) return new Response("No encontramos ese archivo.", { status: 404 });

  const { data: signed } = await supabase.storage.from("soportes").createSignedUrl(data.object_key, 600);
  if (!signed?.signedUrl) return new Response("No se pudo abrir el archivo. Intenta de nuevo.", { status: 502 });

  // Sin caché: si otra persona entra en el mismo navegador, se vuelven a revisar los permisos.
  return new Response(null, { status: 302, headers: { Location: signed.signedUrl, "Cache-Control": "private, no-store" } });
}
