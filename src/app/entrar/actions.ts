"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { MAX_INTENTOS, MINUTOS_BLOQUEO, PIN_VALIDO, verificarPin } from "@/lib/auth/pin";
import { cerrarSesion, crearSesion } from "@/lib/auth/session";

export type EstadoEntrar = { error?: string };

export async function entrar(_prev: EstadoEntrar, form: FormData): Promise<EstadoEntrar> {
  const usuario = String(form.get("usuario") ?? "").trim().toLowerCase();
  const pin = String(form.get("pin") ?? "");
  if (!usuario || !PIN_VALIDO.test(pin)) return { error: "Escribí tu usuario y tu PIN de números." };

  const [u] = await db().select().from(schema.usuarios).where(eq(schema.usuarios.usuario, usuario));
  // Mismo mensaje si no existe o si el PIN está mal: no revelamos qué usuarios hay.
  const mal = { error: "Usuario o PIN incorrecto. Probá de nuevo." };
  if (!u) return mal;

  if (u.bloqueadoHasta && u.bloqueadoHasta > new Date()) {
    return { error: "Muchos intentos. Esperá unos minutos o pedile ayuda a tu docente." };
  }

  if (!(await verificarPin(pin, u.pinHash))) {
    const intentos = u.intentosFallidos + 1;
    await db()
      .update(schema.usuarios)
      .set({
        intentosFallidos: intentos >= MAX_INTENTOS ? 0 : intentos,
        bloqueadoHasta: intentos >= MAX_INTENTOS ? new Date(Date.now() + MINUTOS_BLOQUEO * 60_000) : null,
      })
      .where(eq(schema.usuarios.id, u.id));
    return mal;
  }

  await db()
    .update(schema.usuarios)
    .set({ intentosFallidos: 0, bloqueadoHasta: null, ultimoIngreso: new Date() })
    .where(eq(schema.usuarios.id, u.id));
  await crearSesion({ usuarioId: u.id, rol: u.rol, v: u.versionSesion });
  // Marca para que la terminal repita la demo de bienvenida (se consume en /jugar/tortuga).
  (await cookies()).set("portal_demo", "1", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 600 });
  redirect(u.rol === "docente" ? "/docente" : "/jugar");
}

export async function salir() {
  await cerrarSesion();
  redirect("/entrar");
}
