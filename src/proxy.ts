import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

/**
 * Filtro previo de acceso (en Next 16 el middleware se llama Proxy).
 *
 * Refresca la sesión de Supabase y manda a /login a quien no la tenga. La
 * comprobación que de verdad protege los datos es RLS en la base, y
 * `verifySession()` en el layout del panel revisa además que el usuario
 * pertenezca a la empresa.
 */

/** Prefijos que exigen sesión. Todo lo demás es público. */
const RUTAS_PROTEGIDAS = [
  "/dashboard",
  "/cobros",
  "/pagos",
  "/resumen",
  "/operario",
  "/cuentas",
  "/salidas",
  "/maquinas",
  "/clientes",
  "/presupuesto",
];

/** Copia las cookies de sesión refrescadas a una redirección. */
function redirectWithCookies(url: URL, from: NextResponse) {
  const redirect = NextResponse.redirect(url);
  from.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}

export async function proxy(request: NextRequest) {
  const { response, userId, sinConexion } = await updateSession(request);
  const { pathname } = request.nextUrl;

  const esProtegida = RUTAS_PROTEGIDAS.some(
    (ruta) => pathname === ruta || pathname.startsWith(`${ruta}/`)
  );

  // Una Server Action sin sesión no se redirige: la acción misma responde
  // "Tu sesión se cerró" y la pantalla lo muestra (si no, el aviso de
  // "Guardando…" quedaría esperando una respuesta que nunca llega).
  const esAccion = request.method === "POST" && request.headers.has("next-action");

  // Sin conexión con Supabase sigue: la página muestra "Intentar de nuevo" en vez de pedir la clave.
  if (esProtegida && !userId && !esAccion && !sinConexion) {
    const url = new URL("/login", request.nextUrl);
    // Para devolver al usuario a donde iba después de entrar.
    url.searchParams.set("next", pathname + request.nextUrl.search);
    return redirectWithCookies(url, response);
  }

  // Con sesión activa no tiene sentido volver a ver el formulario de acceso,
  // salvo que el panel lo haya mandado aquí con un aviso (usuario sin empresa).
  if (pathname === "/login" && userId && !request.nextUrl.searchParams.has("aviso")) {
    return redirectWithCookies(new URL("/dashboard", request.nextUrl), response);
  }

  return response;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.\\w+$).*)"],
};
