"use client";

import { deletePushSubscription, pushPublicKey, savePushSubscription } from "./actions";

/**
 * Avisos con la app cerrada (D-006 etapa B). Todos usan Android (D-019):
 * Chrome soporta Web Push sin instalar la app, pero instalada se abre como app.
 */

const AVISOS_AL_SALIR = "excaval-avisos-al-salir";

export type PushState = "no-soportado" | "bloqueado" | "activo" | "inactivo";

export function pushSupported(): boolean {
  return typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

async function registration(): Promise<ServiceWorkerRegistration> {
  const existing = await navigator.serviceWorker.getRegistration("/");
  return existing ?? navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
}

export async function pushState(): Promise<PushState> {
  if (!pushSupported()) return "no-soportado";
  if (Notification.permission === "denied") return "bloqueado";
  const reg = await registration();
  const sub = await reg.pushManager.getSubscription();
  return sub && Notification.permission === "granted" ? "activo" : "inactivo";
}

function keyToBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64url.length % 4)) % 4);
  const raw = atob((base64url + padding).replace(/-/g, "+").replace(/_/g, "/"));
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

/** Pide permiso, suscribe este celular y manda un aviso de prueba. Devuelve el error para mostrar, o null. */
export async function enablePush(): Promise<string | null> {
  if (!pushSupported()) return "Este navegador no permite avisos. Abre la app en Chrome.";
  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    return "No diste permiso. Puedes activarlo en los ajustes de Chrome → Notificaciones.";
  }
  const key = await pushPublicKey().catch(() => null);
  if (!key?.ok) return key && !key.ok ? key.error : "Sin conexión. Intenta de nuevo.";
  const reg = await registration();
  await navigator.serviceWorker.ready;
  const sub =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyToBytes(key.data.key) }));
  const json = sub.toJSON();
  const saved = await savePushSubscription({
    endpoint: json.endpoint ?? "",
    p256dh: json.keys?.p256dh ?? "",
    auth: json.keys?.auth ?? "",
    userAgent: navigator.userAgent,
  }).catch(() => null);
  if (!saved?.ok) return saved && !saved.ok ? saved.error : "Sin conexión. Intenta de nuevo.";
  localStorage.removeItem(AVISOS_AL_SALIR);
  return null;
}

export async function disablePush(): Promise<void> {
  if (!pushSupported()) return;
  const reg = await navigator.serviceWorker.getRegistration("/");
  const sub = await reg?.pushManager.getSubscription();
  if (sub) {
    await deletePushSubscription(sub.endpoint).catch(() => null);
    await sub.unsubscribe();
  }
}

/**
 * Al cerrar sesión: este celular deja de recibir los avisos de plata de quien sale
 * (D-054). Queda anotado para ofrecer activarlos otra vez cuando alguien entre.
 */
export async function disablePushOnLogout(): Promise<void> {
  if (!pushSupported()) return;
  const reg = await navigator.serviceWorker.getRegistration("/");
  if (!(await reg?.pushManager.getSubscription())) return;
  await disablePush();
  localStorage.setItem(AVISOS_AL_SALIR, "1");
}

/** ¿Los avisos estaban activos y se apagaron por cerrar sesión? */
export function pushOffByLogout(): boolean {
  return localStorage.getItem(AVISOS_AL_SALIR) === "1";
}

/** ¿Se abrió como app instalada (pantalla de inicio)? */
export function isInstalled(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(display-mode: standalone)").matches;
}
