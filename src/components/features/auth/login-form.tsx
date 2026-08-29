"use client";

import { useActionState } from "react";
import { AlertTriangle, ArrowRight, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { login, loginWithGoogle, type LoginState } from "@/lib/auth/actions";
import { GOOGLE_HABILITADO } from "@/lib/auth/provider";

const ESTADO_INICIAL: LoginState = {};

/** Marca de Google — se dibuja aquí porque lucide no trae logos de marca. */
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
  const [state, action, pending] = useActionState(login, ESTADO_INICIAL);
  const [googleState, googleAction, googlePending] = useActionState(
    loginWithGoogle,
    ESTADO_INICIAL,
  );

  const error = state.error ?? googleState.error;

  return (
    <div className="w-full max-w-[400px]">
      <form action={action} className="flex flex-col gap-4">
        <input type="hidden" name="next" value={next} />

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="email"
            className="font-heading text-[11px] font-semibold tracking-[.14em] text-text-3 uppercase"
          >
            Correo
          </label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            defaultValue={state.email}
            placeholder="admin@excaval.co"
            required
            aria-invalid={error ? true : undefined}
            className="h-12 rounded-none border-divider-strong bg-paper px-3 text-[15px]"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="password"
            className="font-heading text-[11px] font-semibold tracking-[.14em] text-text-3 uppercase"
          >
            Contraseña
          </label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            required
            aria-invalid={error ? true : undefined}
            className="h-12 rounded-none border-divider-strong bg-paper px-3 text-[15px]"
          />
        </div>

        {error ? (
          <p
            role="alert"
            className="flex items-start gap-2 border border-status-maintenance bg-status-maintenance-bg p-2.5 text-[13px] leading-[1.4] text-status-maintenance-text"
          >
            <AlertTriangle className="mt-px h-4 w-4 shrink-0" strokeWidth={1.8} />
            {error}
          </p>
        ) : null}

        <Button
          type="submit"
          disabled={pending}
          className="mt-1 min-h-12 w-full gap-2 text-[15px]"
        >
          {pending ? "Entrando…" : "Entrar"}
          {!pending ? <ArrowRight className="h-4 w-4" strokeWidth={1.8} /> : null}
        </Button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-divider" />
        <span className="font-heading text-[10.5px] font-semibold tracking-[.14em] text-text-3 uppercase">
          o
        </span>
        <span className="h-px flex-1 bg-divider" />
      </div>

      <form action={googleAction}>
        <Button
          type="submit"
          variant="outline"
          disabled={!GOOGLE_HABILITADO || googlePending}
          className="min-h-12 w-full gap-2.5 text-[14px] normal-case tracking-normal"
        >
          <GoogleIcon className="h-[18px] w-[18px]" />
          Continuar con Google
        </Button>
      </form>

      {!GOOGLE_HABILITADO ? (
        <p className="mt-2 text-center text-[11.5px] text-text-3">
          Disponible al conectar Supabase.
        </p>
      ) : null}

      <p className="mt-6 flex items-start gap-2 border border-dashed border-[rgba(20,20,20,.3)] p-2.5 text-[12px] leading-[1.45] text-text-3">
        <Lock className="mt-px h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
        Acceso restringido a la gerencia. Si eres cliente y buscas alquilar una
        máquina, vuelve al inicio y escríbenos por WhatsApp.
      </p>
    </div>
  );
}
