"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { AlertTriangle, BellOff, BellRing, Check, Info, Loader2, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MenuCard } from "@/components/shared/menu-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { showActionToast, showErrorToast } from "@/components/layout/action-toast";
import { useExcavalData } from "@/lib/excaval/data-context";
import { disablePush, enablePush, isInstalled, pushOffByLogout, pushState, type PushState } from "@/lib/excaval/push";
import { sendTestPush } from "@/lib/excaval/actions";
import { cn } from "@/lib/utils";

/**
 * Avisos con la app cerrada e instalación en Android (agy Fase 4 §1a, §1b).
 * El permiso se pide solo al tocar un botón, nunca al entrar.
 */

// ── "Instalar" de Chrome (beforeinstallprompt), compartido por toda la app ──
interface InstallEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}
let installEvent: InstallEvent | null = null;
const installListeners = new Set<() => void>();
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    installEvent = e as InstallEvent;
    installListeners.forEach((l) => l());
  });
  window.addEventListener("appinstalled", () => {
    installEvent = null;
    installListeners.forEach((l) => l());
  });
}
function useInstallEvent(): InstallEvent | null {
  return useSyncExternalStore(
    (l) => {
      installListeners.add(l);
      return () => installListeners.delete(l);
    },
    () => installEvent,
    () => null
  );
}

const subscribeNoop = () => () => {};
/** true solo en el navegador ya montado (evita diferencias con el servidor). */
function useMounted(): boolean {
  return useSyncExternalStore(subscribeNoop, () => true, () => false);
}

const DISMISS_DAYS = 14;
function dismissedRecently(key: string): boolean {
  const at = Number(localStorage.getItem(key) ?? 0);
  return Date.now() - at < DISMISS_DAYS * 86400000;
}

function usePushState(): [PushState | null, () => void] {
  const [state, setState] = useState<PushState | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    void pushState().then((s) => alive && setState(s));
    return () => {
      alive = false;
    };
  }, [tick]);
  return [state, () => setTick((t) => t + 1)];
}

async function activate(onDone: () => void): Promise<void> {
  const error = await enablePush();
  if (error) showErrorToast("avisos", error);
  else showActionToast("Listo. Te avisaremos a las 6:00 a. m. cuando haya algo pendiente.");
  onDone();
}

// ── Pasos para instalar ─────────────────────────────────────────────────
function InstallSteps() {
  return (
    <div className="mt-2">
      <ol className="flex list-decimal flex-col gap-1 pl-5 text-body text-ink">
        <li>Toca los tres puntos (⋮) arriba a la derecha en Chrome.</li>
        <li>Toca &quot;Agregar a la pantalla principal&quot; y luego &quot;Instalar&quot;.</li>
      </ol>
      <p className="mt-1 text-meta text-text-2">Quedará el icono amarillo de EXCAVAL junto a tus demás apps.</p>
    </div>
  );
}

function InstallBlock({ onLater, className }: { onLater?: () => void; className?: string }) {
  const event = useInstallEvent();
  const [showSteps, setShowSteps] = useState(false);
  return (
    <div className={cn("p-4", className)}>
      {/* En "Tu cuenta" el título ya está en la tarjeta. */}
      {onLater ? (
        <p className="flex items-center gap-2 text-section font-semibold text-ink">
          <Smartphone aria-hidden className="h-6 w-6 shrink-0" /> Pon EXCAVAL en tu pantalla de inicio
        </p>
      ) : null}
      <p className="mt-1 text-body text-text-2">Ábrela con un toque, igual que WhatsApp, sin buscar la página en Chrome.</p>
      {showSteps || !event ? <InstallSteps /> : null}
      <div className="mt-3 flex flex-col gap-2 sm:grid sm:grid-cols-2">
        {event ? (
          <Button
            type="button"
            onClick={async () => {
              await event.prompt();
              const choice = await event.userChoice;
              if (choice.outcome === "accepted") showActionToast("EXCAVAL se está agregando a tu pantalla de inicio.");
            }}
          >
            Instalar EXCAVAL
          </Button>
        ) : null}
        {event && !showSteps ? (
          <Button type="button" variant="outline" onClick={() => setShowSteps(true)}>
            Cómo instalarla
          </Button>
        ) : null}
        {onLater ? (
          <Button type="button" variant="ghost" onClick={onLater}>
            Ahora no
          </Button>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Tarjeta del Inicio: primero invitar a instalar (en Android sin instalar),
 * luego activar avisos. Máximo una a la vez; "Ahora no" la oculta 14 días.
 */
export function SetupCard() {
  const role = useExcavalData((d) => d.me.role);
  const mounted = useMounted();
  const [state, refresh] = usePushState();
  const [, force] = useState(0);
  const [busy, setBusy] = useState(false);
  if (!mounted) return null;

  const android = /Android/i.test(navigator.userAgent);
  if (android && !isInstalled() && !dismissedRecently("excaval-instalar-ahora-no")) {
    return (
      <InstallBlock
        className="rounded-lg bg-paper"
        onLater={() => {
          localStorage.setItem("excaval-instalar-ahora-no", String(Date.now()));
          force((n) => n + 1);
        }}
      />
    );
  }

  if (role === "accountant" || role === "operator" || state !== "inactivo") return null;
  // Con permiso dado y avisos apagados, la persona los apagó a propósito… o cerró sesión.
  if (Notification.permission !== "default" && !pushOffByLogout()) return null;
  if (dismissedRecently("excaval-avisos-ahora-no")) return null;

  return (
    <div className="rounded-lg bg-paper p-4">
      <p className="flex items-center gap-2 text-section font-semibold text-ink">
        <BellRing aria-hidden className="h-6 w-6 shrink-0" /> Recibe un aviso a las 6:00 a. m.
      </p>
      <p className="mt-1 text-body text-text-2">
        Te avisamos en el celular cuando algo vence o falta aprobar, sin tener que abrir la app.
      </p>
      <div className="mt-3 flex flex-col gap-2 sm:grid sm:grid-cols-2">
        <Button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await activate(refresh);
            setBusy(false);
          }}
        >
          {busy ? <Loader2 aria-hidden className="animate-spin" /> : null}
          {busy ? "Activando…" : "Activar avisos en este celular"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            localStorage.setItem("excaval-avisos-ahora-no", String(Date.now()));
            force((n) => n + 1);
          }}
        >
          Ahora no
        </Button>
      </div>
    </div>
  );
}

const ESTADO: Record<PushState, string> = {
  activo: "Activados, a las 6:00 a. m.",
  inactivo: "Apagados. Toca para activarlos",
  bloqueado: "Bloqueados. Mira cómo activarlos",
  "no-soportado": "Este navegador no los permite",
};

/** Tarjetas de "Tu cuenta": los avisos en este celular y la instalación. */
export function PushSettings() {
  const role = useExcavalData((d) => d.me.role);
  const mounted = useMounted();
  const [state, refresh] = usePushState();
  const [busy, setBusy] = useState(false);
  if (!mounted) return null;

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    await fn();
    setBusy(false);
    refresh();
  };

  const avisos =
    role === "accountant" || role === "operator" ? null : (
      <MenuCard icon={<BellRing strokeWidth={2} />} title="Avisos en este celular" sub={state ? ESTADO[state] : "Revisando…"}>
        <div className="flex flex-col gap-3 p-4">
          {state === null ? (
            <p className="text-meta text-text-2">Revisando…</p>
          ) : state === "no-soportado" ? (
            <>
              <StatusBadge tone="off" icon={Info} className="w-fit">
                No disponible aquí
              </StatusBadge>
              <p className="text-body text-ink">
                Este navegador no permite avisos con la app cerrada. Abre EXCAVAL en Chrome de Android para activarlos.
              </p>
            </>
          ) : state === "bloqueado" ? (
            <>
              <StatusBadge tone="maintenance" icon={AlertTriangle} className="w-fit">
                Bloqueados en el celular
              </StatusBadge>
              <p className="text-body text-ink">
                Le dijiste que no al navegador. Para activarlos: toca el candado arriba junto a la dirección, entra a
                Permisos y activa Notificaciones. Luego vuelve aquí.
              </p>
              <Button type="button" variant="outline" onClick={refresh}>
                Ya los activé, comprobar
              </Button>
            </>
          ) : state === "activo" ? (
            <>
              <StatusBadge tone="working" icon={Check} className="w-fit">
                Activados
              </StatusBadge>
              <p className="text-body text-ink">Recibirás un solo aviso diario a las 6:00 a. m. cuando haya algo por atender.</p>
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    const res = await sendTestPush().catch(() => null);
                    if (res?.ok) showActionToast("Aviso de prueba enviado. Debe llegar en unos segundos.");
                    else showErrorToast("avisos", res && !res.ok ? res.error : "No se pudo enviar el aviso de prueba.");
                  })
                }
              >
                Enviar aviso de prueba
              </Button>
              <Button type="button" variant="ghost" disabled={busy} onClick={() => run(disablePush)}>
                <BellOff aria-hidden /> Desactivar en este celular
              </Button>
            </>
          ) : (
            <>
              {Notification.permission === "granted" ? (
                <>
                  <StatusBadge tone="off" icon={BellOff} className="w-fit">
                    Desactivados
                  </StatusBadge>
                  <p className="text-body text-ink">Este celular no recibirá avisos hasta que los vuelvas a activar.</p>
                </>
              ) : (
                <p className="text-body text-ink">Activa los avisos para recibir un resumen a las 6:00 a. m. si hay algo pendiente.</p>
              )}
              <Button type="button" disabled={busy} onClick={() => run(() => activate(() => undefined))}>
                {busy ? <Loader2 aria-hidden className="animate-spin" /> : null}
                {busy ? "Activando…" : "Activar avisos en este celular"}
              </Button>
            </>
          )}
        </div>
      </MenuCard>
    );

  return (
    <>
      {avisos}
      {isInstalled() ? (
        <MenuCard icon={<Check strokeWidth={2.4} />} title="EXCAVAL en tu pantalla de inicio" sub="Ya está instalada en este celular" />
      ) : (
        <MenuCard icon={<Smartphone strokeWidth={2} />} title="Pon EXCAVAL en tu pantalla de inicio" sub="Ábrela con un toque, igual que WhatsApp">
          <InstallBlock />
        </MenuCard>
      )}
    </>
  );
}
