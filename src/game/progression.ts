import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Progreso } from "@/db/schema";
import type { EventoJuego } from "./eventos";
import { NIVEL_INICIAL, llavesHasta, nivelPorId, siguienteNivel, type Condicion } from "./levels";

type Contadores = Record<string, number>;

export async function obtenerProgreso(usuarioId: string): Promise<Progreso> {
  const [p] = await db().select().from(schema.progreso).where(eq(schema.progreso.usuarioId, usuarioId));
  if (p) return p;
  const [nuevo] = await db()
    .insert(schema.progreso)
    .values({ usuarioId, nivel: NIVEL_INICIAL, desbloqueos: llavesHasta(NIVEL_INICIAL) })
    .onConflictDoNothing()
    .returning();
  return nuevo ?? (await obtenerProgreso(usuarioId));
}

export async function tieneLlave(usuarioId: string, llave: string) {
  const p = await obtenerProgreso(usuarioId);
  return p.desbloqueos.includes(llave);
}

/** Aplica un evento, guarda la bitácora y sube de nivel si corresponde. */
export async function registrarEvento(usuarioId: string, evento: EventoJuego) {
  const p = await obtenerProgreso(usuarioId);
  const estado = { ...(p.estado ?? {}) } as { contadores?: Contadores };
  const contadores: Contadores = { ...(estado.contadores ?? {}) };

  if (evento.tipo === "comando") {
    if (evento.ok) contadores.comandos = (contadores.comandos ?? 0) + 1;
  } else if (evento.tipo === "contador") {
    contadores[evento.nombre] = (contadores[evento.nombre] ?? 0) + evento.delta;
  } else if (evento.tipo === "desafio") {
    await db()
      .insert(schema.desafios)
      .values({ usuarioId, desafioId: evento.id, estrellas: evento.estrellas, comandosUsados: evento.comandos })
      .onConflictDoUpdate({
        target: [schema.desafios.usuarioId, schema.desafios.desafioId],
        set: {
          estrellas: sql`greatest(${schema.desafios.estrellas}, ${evento.estrellas})`,
          intentos: sql`${schema.desafios.intentos} + 1`,
        },
      });
  }

  await db().insert(schema.eventos).values({ usuarioId, tipo: evento.tipo, nivel: p.nivel, datos: evento });
  await db()
    .update(schema.progreso)
    .set({ estado: { ...estado, contadores }, actualizadoEn: new Date() })
    .where(eq(schema.progreso.usuarioId, usuarioId));
  return revisarNivel(usuarioId);
}

/**
 * Mira si el chico cumple lo que pide su nivel y, si es así, lo sube (puede subir varios seguidos).
 * Es el único lugar que decide subir de nivel: lo llaman los eventos (/api/progreso) y el guardado de
 * la tortuga (/api/tortuga). `recargar` avisa si el nivel nuevo trae algo que la terminal solo
 * agarra recargando (una intro, PORTAL, herramientas...).
 */
export async function revisarNivel(usuarioId: string) {
  const p = await obtenerProgreso(usuarioId);
  const estado = (p.estado ?? {}) as { contadores?: Contadores; tortuga?: { stats?: Record<string, unknown> } };
  const contadores = estado.contadores ?? {};
  const stats = estado.tortuga?.stats ?? {};
  let nivel = p.nivel;
  let puntos = p.puntos;
  let desbloqueos = p.desbloqueos;
  let subio: string | null = null;
  let recargar = false;

  for (let vuelta = 0; vuelta < 20; vuelta++) {
    const sig = siguienteNivel(nivel);
    if (!sig || !(await cumpleCondiciones(usuarioId, nivelPorId(nivel).paraPasar, contadores, stats))) break;
    puntos += nivelPorId(nivel).puntosAlPasar;
    await db().insert(schema.eventos).values({ usuarioId, tipo: "nivel", nivel: sig.id, datos: { desde: nivel } });
    desbloqueos = Array.from(new Set([...desbloqueos, ...sig.desbloquea]));
    recargar ||= Boolean(sig.intro) || sig.desbloquea.some((l) => !l.startsWith("cmd:") && !l.startsWith("premio:"));
    nivel = sig.id;
    subio = sig.id;
  }

  if (subio) {
    await db()
      .update(schema.progreso)
      .set({ nivel, puntos, desbloqueos, actualizadoEn: new Date() })
      .where(eq(schema.progreso.usuarioId, usuarioId));
  }
  return { nivel, puntos, desbloqueos, subio, recargar };
}

/** Valor de una medida de la terminal (las listas cuentan por su largo). */
function medida(stats: Record<string, unknown>, nombre: string) {
  const v = stats[nombre];
  return Array.isArray(v) ? v.length : typeof v === "number" ? v : 0;
}

async function cumpleCondiciones(usuarioId: string, conds: Condicion[], contadores: Contadores, stats: Record<string, unknown>) {
  if (conds.length === 0) return false; // último nivel
  for (const c of conds) {
    if (c.tipo === "medida" && medida(stats, c.medida) < c.minimo) return false;
    if (c.tipo === "contador" && (contadores[c.nombre] ?? 0) < c.minimo) return false;
    if (c.tipo === "desafio") {
      const [d] = await db()
        .select({ estrellas: schema.desafios.estrellas })
        .from(schema.desafios)
        .where(and(eq(schema.desafios.usuarioId, usuarioId), eq(schema.desafios.desafioId, c.id)));
      if (!d || d.estrellas < c.estrellas) return false;
    }
  }
  return true;
}

/** Comando docente: lleva a un chico (o a toda la clase) hasta un nivel. */
export async function desbloquearHasta(usuarioId: string, nivelId: string) {
  nivelPorId(nivelId); // valida
  await obtenerProgreso(usuarioId);
  await db()
    .update(schema.progreso)
    .set({ nivel: nivelId, desbloqueos: llavesHasta(nivelId), actualizadoEn: new Date() })
    .where(eq(schema.progreso.usuarioId, usuarioId));
}
