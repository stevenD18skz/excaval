import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth/token";

/**
 * Filtro previo de acceso (en Next 16 el middleware se llama Proxy).
 *
 * Solo lee la cookie — nada de base de datos, porque corre en cada navegación
 * incluidas las precargas. La comprobación que realmente protege los datos está
 * en `verifySession()` dentro del layout de administración.
 */

/** Prefijos que exigen sesión. Todo lo demás es público. */
const RUTAS_PROTEGIDAS = [
  "/dashboard",
  "/cuentas",
  "/salidas",
  "/maquinas",
  "/clientes",
  "/presupuesto",
];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = verifySessionToken(
    request.cookies.get(SESSION_COOKIE)?.value,
  );

  const esProtegida = RUTAS_PROTEGIDAS.some(
    (ruta) => pathname === ruta || pathname.startsWith(`${ruta}/`),
  );

  if (esProtegida && !session) {
    const url = new URL("/login", request.nextUrl);
    // Para devolver al usuario a donde iba después de entrar.
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  // Con sesión activa no tiene sentido volver a ver el formulario de acceso.
  if (pathname === "/login" && session) {
    return NextResponse.redirect(new URL("/dashboard", request.nextUrl));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\.\w+$).*)"],
};
