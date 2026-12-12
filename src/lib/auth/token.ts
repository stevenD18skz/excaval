import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Firma y verificación del token de sesión.
 *
 * Este módulo no importa nada de Next ni de React a propósito: lo usan tanto el
 * proxy como los Server Components. Cuando se migre a Supabase Auth, el token
 * propio desaparece y estas funciones se reemplazan por `supabase.auth.getUser()`.
 */

/** Datos que viajan dentro de la cookie de sesión. */
export interface SessionPayload {
  /** Identificador del usuario. Con Supabase pasará a ser el `user.id` (uuid). */
  userId: string;
  email: string;
  name: string;
  /** Epoch en milisegundos. */
  expiresAt: number;
}

export const SESSION_COOKIE = "excaval_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 8; // 8 horas de jornada

const DEV_SECRET = "excaval-desarrollo-local-no-usar-en-produccion";

/**
 * Clave de firma. En producción `AUTH_SECRET` es obligatoria: sin ella
 * cualquiera podría firmar una sesión con el valor de respaldo, que está en el
 * código. Se lee al firmar/verificar (no al importar) para que `next build`
 * no falle en una máquina sin la variable.
 */
function getSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Falta la variable de entorno AUTH_SECRET. Defínela en Vercel (Settings → Environment Variables) antes de desplegar."
    );
  }
  return DEV_SECRET;
}

function base64url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function sign(data: string): string {
  return base64url(createHmac("sha256", getSecret()).update(data).digest());
}

/** Serializa el payload en un token `<datos>.<firma>`. */
export function signSessionToken(payload: SessionPayload): string {
  const data = base64url(JSON.stringify(payload));
  return `${data}.${sign(data)}`;
}

/** Devuelve el payload si la firma es válida y la sesión no expiró; si no, `null`. */
export function verifySessionToken(
  token: string | undefined,
): SessionPayload | null {
  if (!token) return null;

  const [data, signature] = token.split(".");
  if (!data || !signature) return null;

  const expected = sign(data);
  // Comparación en tiempo constante: `timingSafeEqual` exige la misma longitud.
  if (
    signature.length !== expected.length ||
    !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
  ) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(data, "base64url").toString(),
    ) as SessionPayload;

    if (typeof payload.expiresAt !== "number" || payload.expiresAt < Date.now()) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}
