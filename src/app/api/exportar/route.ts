import { zipSync, strToU8 } from "fflate";
import { getMember } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import { fetchAll, fetchByIds } from "@/lib/supabase/fetch-all";
import type { Tables } from "@/lib/supabase/database.types";
import { EXPENSE_CAT_META, METHOD_LABEL, type ExpenseCat, type PaymentMethod } from "@/lib/excaval/types";

/**
 * Exportar el mes (agy Fase 4 §3): Excel (CSV con BOM, separador ";", que Excel
 * en español abre bien) o ZIP con las fotos y PDF de soporte. Todo se lee con la
 * sesión de quien descarga (RLS): nadie baja datos de otra empresa.
 * Lo anulado no sale, igual que en la pantalla: así =SUMA() da el mismo balance.
 * Si algo no se pudo leer, no se entrega un archivo incompleto.
 */

type Settlement = Tables<"settlements">;
type Supabase = Awaited<ReturnType<typeof createClient>>;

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

async function readMonth(supabase: Supabase, desde: string, hasta: string) {
  const all = await fetchAll<Settlement>((a, b) =>
    supabase
      .from("settlements")
      .select("*")
      .gte("occurred_on", desde)
      .lt("occurred_on", hasta)
      .order("occurred_on")
      .order("created_at")
      .order("id")
      .range(a, b)
  );
  const obligations = await fetchByIds<Tables<"obligations">>([...new Set(all.map((s) => s.obligation_id))], (ids, a, b) =>
    supabase.from("obligations").select("*").in("id", ids).is("voided_at", null).order("id").range(a, b)
  );
  const vigentes = new Set(obligations.map((o) => o.id));
  const settlements = all.filter((s) => vigentes.has(s.obligation_id));

  type Attachment = Pick<Tables<"attachments">, "id" | "obligation_id" | "settlement_id" | "object_key" | "mime_type">;
  const attachmentsBy = (column: "obligation_id" | "settlement_id", of: string[]) =>
    fetchByIds<Attachment>(of, (ids, a, b) =>
      supabase
        .from("attachments")
        .select("id, obligation_id, settlement_id, object_key, mime_type")
        .in(column, ids)
        .order("id")
        .range(a, b)
    );
  const [parties, machines, members, byObligation, bySettlement] = await Promise.all([
    fetchAll<Pick<Tables<"parties">, "id" | "name" | "tax_id">>((a, b) =>
      supabase.from("parties").select("id, name, tax_id").order("id").range(a, b)
    ),
    fetchAll<Pick<Tables<"machines">, "id" | "code">>((a, b) =>
      supabase.from("machines").select("id, code").order("id").range(a, b)
    ),
    fetchAll<Pick<Tables<"memberships">, "user_id" | "display_name" | "role">>((a, b) =>
      supabase.from("memberships").select("user_id, display_name, role").order("user_id").range(a, b)
    ),
    attachmentsBy("obligation_id", obligations.map((o) => o.id)),
    attachmentsBy("settlement_id", settlements.map((s) => s.id)),
  ]);
  // Un archivo puede colgar de la cuenta y del pago a la vez: una sola vez.
  const attachments = [...new Map([...byObligation, ...bySettlement].map((a) => [a.id, a])).values()];
  return { settlements, obligations, parties, machines, members, attachments };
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

  let loaded: Awaited<ReturnType<typeof readMonth>>;
  try {
    loaded = await readMonth(supabase, desde, hasta);
  } catch (err) {
    console.error("[excaval] exportar falló", err);
    return new Response("No se pudo generar el archivo. Intenta de nuevo.", { status: 500 });
  }
  const { settlements, obligations, parties, machines, members, attachments } = loaded;

  const obById = new Map(obligations.map((o) => [o.id, o]));
  const partyById = new Map(parties.map((p) => [p.id, p]));
  const codeById = new Map(machines.map((mq) => [mq.id, mq.code]));
  const memberById = new Map(members.map((mb) => [mb.user_id, mb]));
  const settlementObligation = new Map(settlements.map((s) => [s.id, s.obligation_id]));

  // Nombre de cada soporte dentro del ZIP (también va en la columna del Excel).
  const filesByObligation = new Map<string, { key: string; path: string }[]>();
  for (const a of attachments) {
    const obId = a.obligation_id ?? (a.settlement_id ? settlementObligation.get(a.settlement_id) : undefined);
    const ob = obId ? obById.get(obId) : undefined;
    if (!ob) continue;
    const firstPay = settlements.find((s) => s.obligation_id === ob.id);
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
  const rows = settlements.flatMap((s: Settlement) => {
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
