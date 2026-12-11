import { NextResponse, type NextRequest } from "next/server";

/**
 * Chequeo optimista: si no hay cookie de sesión, mandar a /entrar.
 * La validación real (firma, versión de sesión) está en src/lib/auth/dal.ts.
 */
export function proxy(request: NextRequest) {
  if (!request.cookies.has("portal_sesion")) {
    return NextResponse.redirect(new URL("/entrar", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/jugar/:path*", "/docente/:path*"],
};
