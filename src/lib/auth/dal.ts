import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { leerSesion } from "./session";

/**
 * Capa de acceso a datos: el único lugar donde se decide quién es el usuario actual.
 * Toda página y route handler que necesite al chico pasa por acá.
 */
export const usuarioActual = cache(async () => {
  const sesion = await leerSesion();
  if (!sesion) return null;
  const [u] = await db()
    .select({
      id: schema.usuarios.id,
      usuario: schema.usuarios.usuario,
      nombreVisible: schema.usuarios.nombreVisible,
      rol: schema.usuarios.rol,
      claseId: schema.usuarios.claseId,
      versionSesion: schema.usuarios.versionSesion,
    })
    .from(schema.usuarios)
    .where(eq(schema.usuarios.id, sesion.usuarioId));
  if (!u || u.versionSesion !== sesion.v) return null;
  return u;
});

export async function requerirUsuario() {
  const u = await usuarioActual();
  if (!u) redirect("/entrar");
  return u;
}

export async function requerirDocente() {
  const u = await requerirUsuario();
  if (u.rol !== "docente") redirect("/jugar");
  return u;
}
