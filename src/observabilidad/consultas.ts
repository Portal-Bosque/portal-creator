import "server-only";
import { and, asc, desc, eq, gte, lt, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { ZONA, diaLocal } from "./registrar";

export { diaLocal };

/** Minutos con el mismo error seguido para avisar que un chico está trabado. */
export const MINUTOS_TRABADO = 5;
const ERRORES_TRABADO = 3;

export type EstadoChico = "trabado" | "activo" | "quieto" | "afuera";

export function estadoDe(a: { ultimaActividad: Date | null; rachaErrores: number | null; erroresDesde: Date | null }, ahora = Date.now()): EstadoChico {
  if (!a.ultimaActividad) return "afuera";
  const quieto = ahora - a.ultimaActividad.getTime();
  if (quieto > 15 * 60_000) return "afuera";
  if ((a.rachaErrores ?? 0) >= ERRORES_TRABADO && a.erroresDesde && ahora - a.erroresDesde.getTime() >= MINUTOS_TRABADO * 60_000)
    return "trabado";
  return quieto > 2 * 60_000 ? "quieto" : "activo";
}

/** Límites de un día de Uruguay en UTC (las columnas guardan UTC). */
function limitesDia(dia: string) {
  return {
    desde: sql`(${dia}::timestamp AT TIME ZONE ${ZONA}) AT TIME ZONE 'UTC'`,
    hasta: sql`((${dia}::timestamp + interval '1 day') AT TIME ZONE ${ZONA}) AT TIME ZONE 'UTC'`,
  };
}

/** Todos los chicos de la clase con lo último que hicieron y su resumen de hoy. */
export async function claseEnVivo(claseId: string) {
  const hoy = diaLocal(new Date());
  return db()
    .select({
      id: schema.usuarios.id,
      usuario: schema.usuarios.usuario,
      nombre: schema.usuarios.nombreVisible,
      nivel: schema.progreso.nivel,
      puntos: schema.progreso.puntos,
      ultimaActividad: schema.actividadActual.ultimaActividad,
      ultimaEntrada: schema.actividadActual.ultimaEntrada,
      ultimoError: schema.actividadActual.ultimoError,
      rachaErrores: schema.actividadActual.rachaErrores,
      erroresDesde: schema.actividadActual.erroresDesde,
      comandosHoy: schema.resumenDia.comandos,
      erroresHoy: schema.resumenDia.errores,
      segundosHoy: schema.resumenDia.segundosActivos,
    })
    .from(schema.usuarios)
    .leftJoin(schema.progreso, eq(schema.progreso.usuarioId, schema.usuarios.id))
    .leftJoin(schema.actividadActual, eq(schema.actividadActual.usuarioId, schema.usuarios.id))
    .leftJoin(schema.resumenDia, and(eq(schema.resumenDia.usuarioId, schema.usuarios.id), eq(schema.resumenDia.dia, hoy)))
    .where(and(eq(schema.usuarios.claseId, claseId), eq(schema.usuarios.rol, "chico")))
    .orderBy(asc(schema.usuarios.nombreVisible));
}

/** Saca números y lo que está entre comillas para agrupar errores parecidos. */
export function moldeError(texto: string) {
  return texto
    .replace(/ Por ejemplo:.*$/, "")
    .replace(/"[^"]*"/g, '"…"')
    .replace(/\d+/g, "N")
    .trim();
}

export function erroresFrecuentes(textos: string[], max = 5) {
  const cuenta = new Map<string, number>();
  for (const t of textos) {
    const m = moldeError(t);
    cuenta.set(m, (cuenta.get(m) ?? 0) + 1);
  }
  return [...cuenta].sort((a, b) => b[1] - a[1]).slice(0, max);
}

/** Primer texto de error de un evento. */
export function textoError(datos: unknown) {
  const lineas = (datos as { lineas?: [string, string][] }).lineas ?? [];
  return lineas.find(([c]) => c.split(" ").includes("error"))?.[1] ?? "";
}

/** Errores de toda la clase en un día. */
export async function erroresDeLaClase(claseId: string, dia: string) {
  const { desde, hasta } = limitesDia(dia);
  const filas = await db()
    .select({ datos: schema.eventos.datos })
    .from(schema.eventos)
    .where(and(eq(schema.eventos.claseId, claseId), eq(schema.eventos.tipo, "error"), gte(schema.eventos.creadoEn, desde), lt(schema.eventos.creadoEn, hasta)));
  return erroresFrecuentes(filas.map((f) => textoError(f.datos)));
}

export async function chicoPorUsuario(usuario: string) {
  const [c] = await db()
    .select({ id: schema.usuarios.id, usuario: schema.usuarios.usuario, nombre: schema.usuarios.nombreVisible, claseId: schema.usuarios.claseId, nivel: schema.progreso.nivel, puntos: schema.progreso.puntos })
    .from(schema.usuarios)
    .leftJoin(schema.progreso, eq(schema.progreso.usuarioId, schema.usuarios.id))
    .where(eq(schema.usuarios.usuario, usuario));
  return c ?? null;
}

export async function diasDeChico(usuarioId: string) {
  return db().select().from(schema.resumenDia).where(eq(schema.resumenDia.usuarioId, usuarioId)).orderBy(desc(schema.resumenDia.dia)).limit(60);
}

export type EventoTerminal = { t: string; tipo: string; nivel: string | null; entrada: string | null; lineas: [string, string][] };

/** Todo lo que pasó en la terminal de un chico en un día, en orden. */
export async function terminalDeChico(usuarioId: string, dia: string): Promise<EventoTerminal[]> {
  const { desde, hasta } = limitesDia(dia);
  const filas = await db()
    .select({ creadoEn: schema.eventos.creadoEn, tipo: schema.eventos.tipo, nivel: schema.eventos.nivel, datos: schema.eventos.datos })
    .from(schema.eventos)
    .where(and(eq(schema.eventos.usuarioId, usuarioId), gte(schema.eventos.creadoEn, desde), lt(schema.eventos.creadoEn, hasta)))
    .orderBy(asc(schema.eventos.creadoEn))
    .limit(5000);
  return filas.map((f) => {
    const d = f.datos as { entrada?: string | null; lineas?: [string, string][]; desde?: string };
    return {
      t: f.creadoEn.toISOString(),
      tipo: f.tipo,
      nivel: f.nivel,
      entrada: d.entrada ?? null,
      lineas: d.lineas ?? [],
    };
  });
}

/** Las notas de un chico, de la más vieja a la más nueva (las ve su docente). */
export async function notasDeChico(usuarioId: string) {
  return db()
    .select({ id: schema.notas.id, texto: schema.notas.texto, nivel: schema.notas.nivel, creadaEn: schema.notas.creadaEn })
    .from(schema.notas)
    .where(eq(schema.notas.usuarioId, usuarioId))
    .orderBy(schema.notas.creadaEn);
}
