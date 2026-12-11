"use server";

import { revalidatePath } from "next/cache";
import { db, schema } from "@/db";
import { requerirDocente } from "@/lib/auth/dal";
import { PIN_VALIDO, hashPin } from "@/lib/auth/pin";

export async function crearChico(form: FormData) {
  const docente = await requerirDocente();
  const usuario = String(form.get("usuario") ?? "").trim().toLowerCase();
  const nombre = String(form.get("nombre") ?? "").trim();
  const pin = String(form.get("pin") ?? "");
  if (!/^[a-z0-9_]{3,20}$/.test(usuario) || !nombre || !PIN_VALIDO.test(pin)) return;
  await db()
    .insert(schema.usuarios)
    .values({ usuario, nombreVisible: nombre, pinHash: await hashPin(pin), rol: "chico", claseId: docente.claseId })
    .onConflictDoNothing();
  revalidatePath("/docente");
}
