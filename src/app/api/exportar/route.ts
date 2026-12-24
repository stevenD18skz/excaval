import { zipSync, strToU8 } from "fflate";
import { getMember } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";
import { EXPENSE_CAT_META, METHOD_LABEL, type ExpenseCat, type PaymentMethod } from "@/lib/excaval/types";

/**
 * Exportar el mes (agy Fase 4 §3): Excel (CSV con BOM, separador ";", que Excel
 * en español abre bien) o ZIP con las fotos y PDF de soporte. Todo se lee con la
 * sesión de quien descarga (RLS): nadie baja datos de otra empresa.
 */

type Settlement = Tables<"settlements">;
type Obligation = Tables<"obligations">;

const SAFE = /[\\/:*?"<>|\s]+/g;
const safe = (text: string) => text.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(SAFE, "-").replace(/-+/g, "-").slice(0, 60);

/** Evita fórmulas en Excel (=, +, -, @ al inicio de un texto). */
function cell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return String(value);
  let text = value.replace(/\r?\n/g, " ");
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return /[;"]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export async function GET(request: Request) {
  const member = await getMember();
  if (member === null || member === "sin-empresa") {
    return new Response("Tu sesión se cerró. Vuelve a entrar.", { status: 401 });
  }
  const url = new URL(request.url);
  const mes = url.searchParams.get("mes") ?? "";
  const tipo = url.searchParams.get("tipo") === "zip" ? "zip" : "csv";
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) return new Response("Mes no válido.", { status: 400 });

  const supabase = await createClient();
  const desde = `${mes}-01`;
  const [y, m] = mes.split("-").map(Number);
  const hasta = new Date(Date.UTC(m === 12 ? y + 1 : y, m === 12 ? 0 : m, 1)).toISOString().slice(0, 10);

  const { data: settlements, error } = await supabase
    .from("settlements")
    .select("*")
    .gte("occurred_on", desde)
    .lt("occurred_on", hasta)
    .order("occurred_on")
    .order("created_at");
  if (error) return new Response("No se pudo generar el archivo. Intenta de nuevo.", { status: 500 });

  const obligationIds = [...new Set((settlements ?? []).map((s) => s.obligation_id))];
  const [{ data: obligations }, { data: parties }, { data: machines }, { data: members }, { data: attachments }] =
    await Promise.all([
      obligationIds.length
        ? supabase.from("obligations").select("*").in("id", obligationIds)
        : Promise.resolve({ data: [] as Obligation[] }),
      supabase.from("parties").select("id, name, tax_id"),
      supabase.from("machines").select("id, code"),
      supabase.from("memberships").select("user_id, display_name, role"),
      obligationIds.length
        ? supabase.from("attachments").select("id, obligation_id, settlement_id, object_key, mime_type").or(
            `obligation_id.in.(${obligationIds.join(",")}),settlement_id.in.(${(settlements ?? []).map((s) => s.id).join(",") || "00000000-0000-0000-0000-000000000000"})`
          )
        : Promise.resolve({ data: [] }),
    ]);

  const obById = new Map((obligations ?? []).map((o) => [o.id, o]));
  const partyById = new Map((parties ?? []).map((p) => [p.id, p]));
  const codeById = new Map((machines ?? []).map((mq) => [mq.id, mq.code]));
  const memberById = new Map((members ?? []).map((mb) => [mb.user_id, mb]));
  const settlementObligation = new Map((settlements ?? []).map((s) => [s.id, s.obligation_id]));

  // Nombre de cada soporte dentro del ZIP (también va en la columna del Excel).
  const filesByObligation = new Map<string, { key: string; path: string }[]>();
  for (const a of attachments ?? []) {
    const obId = a.obligation_id ?? (a.settlement_id ? settlementObligation.get(a.settlement_id) : undefined);
    const ob = obId ? obById.get(obId) : undefined;
    if (!ob) continue;
    const firstPay = (settlements ?? []).find((s) => s.obligation_id === ob.id);
    const day = firstPay?.occurred_on ?? ob.issued_on;
    const ext = a.mime_type === "application/pdf" ? "pdf" : "jpg";
    const party = ob.party_id ? partyById.get(ob.party_id)?.name : undefined;
    const path =
      ob.direction === "receivable"
        ? `entradas/${day}_${safe(ob.reference ?? party ?? "factura")}_${a.id.slice(0, 4)}.${ext}`
        : `salidas/${day}_${safe(EXPENSE_CAT_META[(ob.category ?? "OTRO") as ExpenseCat].label)}_${safe(party ?? ob.concept)}_${a.id.slice(0, 4)}.${ext}`;
    const list = filesByObligation.get(ob.id) ?? [];
    list.push({ key: a.object_key, path });
    filesByObligation.set(ob.id, list);
  }

  if (tipo === "zip") {
    const files: Record<string, Uint8Array> = {};
    const faltan: string[] = [];
    for (const list of filesByObligation.values()) {
      for (const f of list) {
        const { data } = await supabase.storage.from("soportes").download(f.key);
        if (data) files[f.path] = new Uint8Array(await data.arrayBuffer());
        else faltan.push(f.path);
      }
    }
    if (Object.keys(files).length === 0) {
      return faltan.length > 0
        ? new Response("No pudimos descargar las fotos. Intenta de nuevo.", { status: 502 })
        : new Response("Este mes no tiene fotos de recibos.", { status: 404 });
    }
    files["LEEME.txt"] = strToU8(
      `Soportes de EXCAVAL de ${mes}.\r\nentradas/: facturas y comprobantes de cobros.\r\nsalidas/: recibos y comprobantes de gastos y pagos.\r\n` +
        (faltan.length > 0 ? `\r\nOJO, no se pudieron descargar ${faltan.length}:\r\n${faltan.join("\r\n")}\r\n` : "")
    );
    const zip = zipSync(files, { level: 0 });
    return new Response(new Blob([zip.buffer as ArrayBuffer], { type: "application/zip" }), {
      headers: {
        "Content-Disposition": `attachment; filename="EXCAVAL-soportes-${mes}.zip"`,
        "Cache-Control": "no-store",
      },
    });
  }

  const header = [
    "Fecha",
    "Tipo",
    "Categoría",
    "Tercero",
    "NIT o cédula",
    "Concepto",
    "Factura o referencia",
    "Máquina",
    "Medio de pago",
    "Valor (COP)",
    "Estado de revisión",
    "Anotado por",
    "Tiene soporte",
    "Archivo soporte",
    "Nota",
  ];
  const rows = (settlements ?? []).flatMap((s: Settlement) => {
    const ob = obById.get(s.obligation_id);
    if (!ob) return [];
    const entrada = ob.direction === "receivable";
    const reverso = Boolean(s.reverses_id);
    const tipoMov = reverso ? (entrada ? "Reverso entrada" : "Reverso salida") : entrada ? "Entrada" : "Salida";
    const signo = (entrada ? 1 : -1) * (reverso ? -1 : 1);
    const party = ob.party_id ? partyById.get(ob.party_id) : undefined;
    const autor = memberById.get(s.recorded_by);
    const files = filesByObligation.get(ob.id) ?? [];
    return [
      [
        s.occurred_on,
        tipoMov,
        entrada ? "Cobro factura" : EXPENSE_CAT_META[(ob.category ?? "OTRO") as ExpenseCat].label,
        party?.name ?? "",
        party?.tax_id ?? "",
        ob.concept,
        ob.reference ?? "",
        ob.machine_id ? (codeById.get(ob.machine_id) ?? "") : "",
        METHOD_LABEL[s.method as PaymentMethod] ?? "",
        signo * s.amount_cop,
        autor?.role === "owner" ? "Anotado por socio" : s.needs_review ? (s.reviewed_at ? "Revisado" : "Por revisar") : "Revisado",
        autor?.display_name ?? "",
        ob.paper_support || files.length ? "Sí" : "No",
        files.map((f) => f.path).join(" | "),
        s.note ?? "",
      ]
        .map(cell)
        .join(";"),
    ];
  });
  const csv = "﻿" + [header.map(cell).join(";"), ...rows].join("\r\n") + "\r\n";
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="EXCAVAL-movimientos-${mes}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
