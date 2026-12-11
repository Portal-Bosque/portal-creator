import "server-only";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { obtenerProgreso } from "@/game/progression";

/** Los días del resumen se cuentan en hora de Uruguay. */
export const ZONA = "America/Montevideo";
export const diaLocal = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: ZONA }).format(d);

/** Pausas más largas que esto no cuentan como tiempo activo. */
const PAUSA_MAX_MS = 5 * 60_000;

const Linea = z.tuple([z.string().max(30), z.string().max(500)]);

/**
 * Una tanda de lo que pasó en la terminal. Cada evento es lo que el chico envió con Enter
 * más las líneas que la terminal le contestó, tal cual se vieron.
 */
export const Lote = z.object({
  sesion: z.uuid(),
  ahora: z.number(), // reloj del navegador al mandar, para ubicar cada evento en el tiempo del servidor
  eventos: z
    .array(
      z.object({
        t: z.number(),
        tipo: z.enum(["comando", "sesion"]),
        entrada: z.string().max(2000).nullable(),
        lineas: z.array(Linea).max(80),
      }),
    )
    .min(1)
    .max(50),
});
export type Lote = z.infer<typeof Lote>;

type Usuario = { id: string; claseId: string | null };

export async function registrarLote(usuario: Usuario, lote: Lote) {
  const ahora = Date.now();
  const p = await obtenerProgreso(usuario.id);

  const filas = [...lote.eventos]
    .sort((a, b) => a.t - b.t)
    .map((e) => {
      const atras = Math.min(Math.max(lote.ahora - e.t, 0), 10 * 60_000);
      const conError = e.lineas.some(([clase]) => clase.split(" ").includes("error"));
      return {
        usuarioId: usuario.id,
        claseId: usuario.claseId,
        sesionId: lote.sesion,
        tipo: e.tipo === "sesion" ? "sesion" : conError ? "error" : "comando",
        nivel: p.nivel,
        datos: { entrada: e.entrada, lineas: e.lineas },
        creadoEn: new Date(ahora - atras),
        primerError: conError ? (e.lineas.find(([c]) => c.split(" ").includes("error"))?.[1] ?? null) : null,
      };
    });

  await db()
    .insert(schema.eventos)
    .values(filas.map((f) => ({ ...f, primerError: undefined })));

  // Actividad actual: racha de errores y tiempo activo.
  const [previa] = await db()
    .select()
    .from(schema.actividadActual)
    .where(eq(schema.actividadActual.usuarioId, usuario.id));
  let racha = previa?.rachaErrores ?? 0;
  let erroresDesde = previa?.erroresDesde ?? null;
  let ultimoError = previa?.ultimoError ?? null;
  let ultimaEntrada = previa?.ultimaEntrada ?? null;
  let ultimo = previa && previa.sesionId === lote.sesion ? previa.ultimaActividad.getTime() : null;
  const porDia = new Map<string, { comandos: number; errores: number; segundos: number }>();

  for (const f of filas) {
    const dia = diaLocal(f.creadoEn);
    const r = porDia.get(dia) ?? { comandos: 0, errores: 0, segundos: 0 };
    const t = f.creadoEn.getTime();
    if (ultimo !== null && t - ultimo > 0 && t - ultimo <= PAUSA_MAX_MS) r.segundos += Math.round((t - ultimo) / 1000);
    ultimo = t;
    const entrada = (f.datos.entrada ?? "").trim();
    if (f.tipo !== "sesion" && entrada) {
      r.comandos++;
      ultimaEntrada = entrada.slice(0, 200);
      if (f.tipo === "error") {
        r.errores++;
        racha++;
        erroresDesde ??= f.creadoEn;
        ultimoError = f.primerError?.slice(0, 300) ?? null;
      } else {
        racha = 0;
        erroresDesde = null;
      }
    }
    porDia.set(dia, r);
  }

  const actividad = {
    claseId: usuario.claseId,
    sesionId: lote.sesion,
    nivel: p.nivel,
    ultimaActividad: filas[filas.length - 1].creadoEn,
    ultimaEntrada,
    ultimoError,
    rachaErrores: racha,
    erroresDesde,
  };
  await db()
    .insert(schema.actividadActual)
    .values({ usuarioId: usuario.id, ...actividad })
    .onConflictDoUpdate({ target: schema.actividadActual.usuarioId, set: actividad });

  for (const [dia, r] of porDia) {
    await db()
      .insert(schema.resumenDia)
      .values({ usuarioId: usuario.id, dia, nivel: p.nivel, comandos: r.comandos, errores: r.errores, segundosActivos: r.segundos })
      .onConflictDoUpdate({
        target: [schema.resumenDia.usuarioId, schema.resumenDia.dia],
        set: {
          nivel: p.nivel,
          comandos: sql`${schema.resumenDia.comandos} + ${r.comandos}`,
          errores: sql`${schema.resumenDia.errores} + ${r.errores}`,
          segundosActivos: sql`${schema.resumenDia.segundosActivos} + ${r.segundos}`,
        },
      });
  }
}
