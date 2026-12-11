import "server-only";
import { sql } from "drizzle-orm";
import { db, schema } from "@/db";

const LIMITES = {
  mensajes: () => Number(process.env.AI_MAX_MENSAJES_POR_DIA ?? 60),
  assets: () => Number(process.env.AI_MAX_ASSETS_POR_DIA ?? 10),
};

/** Suma 1 al contador del día y devuelve false si se pasó del límite. */
export async function consumirCupo(usuarioId: string, que: "mensajes" | "assets") {
  const hoy = new Date().toISOString().slice(0, 10);
  const col = schema.usoAi[que];
  const [fila] = await db()
    .insert(schema.usoAi)
    .values({ usuarioId, dia: hoy, [que]: 1 })
    .onConflictDoUpdate({
      target: [schema.usoAi.usuarioId, schema.usoAi.dia],
      set: { [que]: sql`${col} + 1` },
    })
    .returning();
  return fila[que] <= LIMITES[que]();
}

export async function sumarTokens(usuarioId: string, entrada: number, salida: number) {
  const hoy = new Date().toISOString().slice(0, 10);
  await db()
    .insert(schema.usoAi)
    .values({ usuarioId, dia: hoy, tokensEntrada: entrada, tokensSalida: salida })
    .onConflictDoUpdate({
      target: [schema.usoAi.usuarioId, schema.usoAi.dia],
      set: {
        tokensEntrada: sql`${schema.usoAi.tokensEntrada} + ${entrada}`,
        tokensSalida: sql`${schema.usoAi.tokensSalida} + ${salida}`,
      },
    });
}

/** Cuánto le queda hoy a un chico: son las "chispas" de PORTAL. */
export async function cupoRestante(usuarioId: string, que: "mensajes" | "assets") {
  const hoy = new Date().toISOString().slice(0, 10);
  const [fila] = await db()
    .select({ usados: schema.usoAi[que] })
    .from(schema.usoAi)
    .where(sql`${schema.usoAi.usuarioId} = ${usuarioId} and ${schema.usoAi.dia} = ${hoy}`);
  const limite = LIMITES[que]();
  return { usados: fila?.usados ?? 0, limite, quedan: Math.max(0, limite - (fila?.usados ?? 0)) };
}
