import "server-only";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { NIVELES, llavesHasta } from "../levels";
import { obtenerProgreso } from "../progression";

/** Lo que guarda la Terminal Tortuga: nivel 0-5, comandos descubiertos, estadísticas y extras (puntos, premios). */
export const EstadoTortuga = z.object({
  nivel: z.number().int().min(0).max(5),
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
 * Guarda el estado de la tortuga y lo refleja en la progresión de la app:
 * el nivel 0-5 de la tortuga es el nivel n0..n5 de src/game/levels.ts. Nunca baja de nivel
 * por esto (un docente puede haber adelantado al chico), y los puntos se quedan con el mayor.
 */
export async function guardarTortuga(usuarioId: string, t: EstadoTortuga) {
  const p = await obtenerProgreso(usuarioId);
  const actual = NIVELES.findIndex((n) => n.id === p.nivel);
  const idx = Math.max(actual, t.nivel);
  const nivel = NIVELES[idx].id;
  const subio = idx > actual;
  await db()
    .update(schema.progreso)
    .set({
      nivel,
      puntos: Math.max(p.puntos, t.extra.puntos ?? 0),
      desbloqueos: Array.from(new Set([...p.desbloqueos, ...llavesHasta(nivel)])),
      estado: { ...p.estado, tortuga: t },
      actualizadoEn: new Date(),
    })
    .where(eq(schema.progreso.usuarioId, usuarioId));
  if (subio) {
    await db().insert(schema.eventos).values({ usuarioId, tipo: "nivel", nivel, datos: { desde: p.nivel, origen: "tortuga" } });
  }
}
