// EXCAVAL · Edge Function "enviar-avisos" (Fase 4, D-006 etapa B).
// La llama el trabajo diario de las 6:00 a.m. (pg_cron + pg_net) y la prueba al
// activar los avisos. Envía por Web Push las notificaciones pendientes de la
// tabla `notifications`. Las llaves VAPID viven en Vault y se crean aquí la
// primera vez ("init"): nunca salen de Supabase.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import postgres from "https://deno.land/x/postgresjs@v3.4.5/mod.js";
import webpush from "npm:web-push@3.6.7";

const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false });
const SUBJECT = "https://excaval.vercel.app";

function b64url(bytes: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

async function secret(name: string): Promise<string | null> {
  const rows = await sql`select decrypted_secret from vault.decrypted_secrets where name = ${name}`;
  return rows[0]?.decrypted_secret ?? null;
}

function sameText(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function init() {
  if (await secret("excaval_vapid_public")) return { created: false };
  const pair = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const publicKey = b64url(await crypto.subtle.exportKey("raw", pair.publicKey));
  const jwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
  await sql`select vault.create_secret(${publicKey}, 'excaval_vapid_public', 'Llave pública VAPID (avisos push)')`;
  await sql`select vault.create_secret(${jwk.d!}, 'excaval_vapid_private', 'Llave privada VAPID (avisos push)')`;
  return { created: true };
}

async function send() {
  const pub = await secret("excaval_vapid_public");
  const priv = await secret("excaval_vapid_private");
  if (!pub || !priv) return { sent: 0, error: "faltan llaves VAPID" };
  webpush.setVapidDetails(SUBJECT, pub, priv);

  const pending = await sql`
    select n.id, n.user_id, n.title, n.body, n.url
    from public.notifications n
    where n.sent_at is null and n.day >= (now() at time zone 'America/Bogota')::date - 1
    order by n.id
    limit 500`;
  let sent = 0;
  let removed = 0;
  for (const n of pending) {
    const subs = await sql`select id, endpoint, p256dh, auth from public.push_subscriptions where user_id = ${n.user_id}`;
    const payload = JSON.stringify({ title: n.title, body: n.body, url: n.url, tag: `excaval-${n.id}` });
    for (const s of subs) {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          payload,
          { TTL: 60 * 60 * 12, urgency: "normal" },
        );
        await sql`update public.push_subscriptions set last_ok_at = now() where id = ${s.id}`;
        sent++;
      } catch (err) {
        const status = (err as { statusCode?: number }).statusCode;
        // 404/410: el celular quitó el permiso o desinstaló la app.
        if (status === 404 || status === 410) {
          await sql`delete from public.push_subscriptions where id = ${s.id}`;
          removed++;
        } else {
          console.error("push falló", status, (err as Error).message);
        }
      }
    }
    await sql`update public.notifications set sent_at = now() where id = ${n.id}`;
  }
  return { notifications: pending.length, sent, removed };
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Usa POST", { status: 405 });
  const expected = await secret("excaval_cron_secret");
  const given = req.headers.get("x-excaval-secret") ?? "";
  if (!expected || !sameText(given, expected)) return new Response("No autorizado", { status: 401 });

  let action = "send";
  try {
    action = (await req.json())?.action ?? "send";
  } catch {
    // cuerpo vacío: enviar
  }
  try {
    const result = action === "init" ? await init() : await send();
    return Response.json({ ok: true, action, ...result });
  } catch (err) {
    console.error(err);
    return Response.json({ ok: false, error: (err as Error).message }, { status: 500 });
  }
});
