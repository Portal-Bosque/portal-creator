import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export const COOKIE_SESION = "portal_sesion";
const DURACION_DIAS = 30;

export type Sesion = { usuarioId: string; rol: "chico" | "docente"; v: number };

function secreto() {
  const s = process.env.SESSION_SECRET;
  if (!s) throw new Error("Falta SESSION_SECRET (ver .env.example)");
  return new TextEncoder().encode(s);
}

export async function crearSesion(sesion: Sesion) {
  const token = await new SignJWT(sesion)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${DURACION_DIAS}d`)
    .sign(secreto());
  (await cookies()).set(COOKIE_SESION, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DURACION_DIAS * 24 * 60 * 60,
  });
}

export async function leerSesion(): Promise<Sesion | null> {
  const token = (await cookies()).get(COOKIE_SESION)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify<Sesion>(token, secreto());
    return { usuarioId: payload.usuarioId, rol: payload.rol, v: payload.v };
  } catch {
    return null;
  }
}

export async function cerrarSesion() {
  (await cookies()).delete(COOKIE_SESION);
}
