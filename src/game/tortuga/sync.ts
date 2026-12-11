import "server-only";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { obtenerProgreso, revisarNivel } from "../progression";

/**
 * Lo que guarda la Terminal Tortuga: su nivel (posición en el recorrido), comandos descubiertos,
 * medidas (stats) y extras (puntos, premios, estrellas). El nivel que vale es el del servidor:
 * el de la tortuga es solo para que festeje al toque.
 */
export const EstadoTortuga = z.object({
  nivel: z.number().int().min(0).max(100),
  d: z.array(z.string().max(40)).max(200),
  stats: z.record(z.string(), z.unknown()),
  extra: z.object({ puntos: z.number().int().min(0).max(100_000).optional() }).passthrough(),
});
export type EstadoTortuga = z.infer<typeof EstadoTortuga>;

export async function leerTortuga(usuarioId: string): Promise<EstadoTortuga | null> {
  const p = await obtenerProgreso(usuarioId);
  const t = (p.estado as { tortuga?: unknown }).tortuga;
  const r = EstadoTortuga.safeParse(t);
  return r.success ? r.data : null;
}

/**
 * Guarda el estado de la tortuga y después revisa si con esas medidas el chico pasa de nivel
 * (las condiciones salen de los datos del nivel, en src/game/niveles). Los puntos se quedan con el mayor.
 */
export async function guardarTortuga(usuarioId: string, t: EstadoTortuga) {
  const p = await obtenerProgreso(usuarioId);
  await db()
    .update(schema.progreso)
    .set({
      puntos: Math.max(p.puntos, t.extra.puntos ?? 0),
      estado: { ...p.estado, tortuga: t },
      actualizadoEn: new Date(),
    })
    .where(eq(schema.progreso.usuarioId, usuarioId));
  const r = await revisarNivel(usuarioId);
  return { subio: r.subio, recargar: r.recargar };
}
