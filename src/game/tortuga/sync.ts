import "server-only";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { NIVELES, llavesHasta } from "../levels";

/** Posición en el recorrido del nivel que corresponde a un nivel de la Terminal Tortuga (por `nivelTortuga`). */
function indiceDeTortuga(nivelTortuga: number) {
  let idx = -1;
  NIVELES.forEach((n, i) => {
    if (n.nivelTortuga !== undefined && n.nivelTortuga <= nivelTortuga) idx = i;
  });
  return idx;
}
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
 * cada nivel del recorrido dice con `nivelTortuga` a qué nivel de la tortuga corresponde. Nunca baja de nivel
 * por esto (un docente puede haber adelantado al chico), y los puntos se quedan con el mayor.
 */
export async function guardarTortuga(usuarioId: string, t: EstadoTortuga) {
  const p = await obtenerProgreso(usuarioId);
  const actual = NIVELES.findIndex((n) => n.id === p.nivel);
  const idx = Math.max(actual, indiceDeTortuga(t.nivel));
  // Si el recorrido no usa niveles de la tortuga (o el chico está fuera del recorrido), el nivel queda igual.
  const nivel = idx >= 0 ? NIVELES[idx].id : p.nivel;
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
