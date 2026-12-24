"use client";

import { useActionState, useState } from "react";
import { unstable_rethrow } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { login, loginWithGoogle, type LoginState } from "@/lib/auth/actions";
import { GOOGLE_HABILITADO } from "@/lib/auth/config";

const ESTADO_INICIAL: LoginState = {};

/** Sin señal, la acción nunca llega al servidor: se dice aquí mismo y se conserva el correo. */
async function entrar(prev: LoginState, form: FormData): Promise<LoginState & { sinSenal?: boolean }> {
  try {
    return await login(prev, form);
  } catch (err) {
    unstable_rethrow(err); // el redirect de "entró bien" también llega como error
    return { error: "Sin conexión. Revisa la señal y vuelve a intentar.", email: String(form.get("email") ?? ""), sinSenal: true };
  }
}

/** Marca de Google: se dibuja aquí porque lucide no trae logos de marca. */
function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 18 18" className={className} aria-hidden>
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62Z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.47-.81 5.96-2.18l-2.92-2.26c-.81.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18Z"
      />
      <path
        fill="#FBBC05"
        d="M3.97 10.72a5.41 5.41 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33Z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.46.89 11.42 0 9 0A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58Z"
      />
    </svg>
  );
}

interface LoginFormProps {
  /** Ruta a la que volver tras entrar, propagada desde `?next=`. */
  next: string;
}

export function LoginForm({ next }: LoginFormProps) {
  const [state, action, pending] = useActionState<LoginState & { sinSenal?: boolean }, FormData>(entrar, ESTADO_INICIAL);
  const [googleState, googleAction, googlePending] = useActionState(
    loginWithGoogle,
    ESTADO_INICIAL,
  );

  const [ver, setVer] = useState(false);
  const error = state.error ?? googleState.error;
  // Sin señal los datos no están mal: no se marcan en rojo.
  const invalido = error && !state.sinSenal ? true : undefined;

  return (
    <div className="w-full">
      <form action={action} className="flex flex-col gap-4">
        <input type="hidden" name="next" value={next} />

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="email"
            className="text-body font-semibold text-ink"
          >
            Correo
          </label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            defaultValue={state.email}
            placeholder="tu.correo@ejemplo.com"
            required
            aria-invalid={invalido}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="password"
            className="text-body font-semibold text-ink"
          >
            Contraseña
          </label>
          <div className="relative">
            <Input
              id="password"
              name="password"
              type={ver ? "text" : "password"}
              autoComplete="current-password"
              required
              aria-invalid={invalido}
              className="pr-24"
            />
            <button
              type="button"
              onClick={() => setVer((v) => !v)}
              aria-label={ver ? "Ocultar la contraseña" : "Ver la contraseña"}
              className="absolute inset-y-0 right-0 min-w-20 rounded-md px-3 text-meta font-semibold text-ink underline underline-offset-4"
            >
              {ver ? "Ocultar" : "Ver"}
            </button>
          </div>
        </div>

        {error ? (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-lg bg-status-maintenance-bg p-3 text-body text-status-maintenance-text"
          >
            <AlertTriangle aria-hidden className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={1.8} />
            {error}
          </p>
        ) : null}

        <Button
          type="submit"
          disabled={pending}
          size="lg"
          className="mt-1 w-full"
        >
          {pending ? "Entrando…" : "Entrar"}
        </Button>
      </form>

      {GOOGLE_HABILITADO ? (
        <>
          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-divider" />
            <span className="text-meta text-text-2">o</span>
            <span className="h-px flex-1 bg-divider" />
          </div>
          <form action={googleAction}>
            <Button
              type="submit"
              variant="outline"
              disabled={googlePending}
              className="w-full"
            >
              <GoogleIcon className="h-5 w-5" />
              Continuar con Google
            </Button>
          </form>
        </>
      ) : null}
    </div>
  );
}
