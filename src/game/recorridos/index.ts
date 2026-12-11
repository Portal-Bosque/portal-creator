/**
 * Qué recorrido se juega. Por ahora uno para toda la app, elegido con la variable de entorno
 * NEXT_PUBLIC_RECORRIDO (por defecto "taller"). Para sumar una versión nueva: un archivo acá y una línea en RECORRIDOS.
 */
import { CATALOGO } from "../niveles/index.ts";
import type { Llave, Nivel } from "../niveles/tipos.ts";
import type { Recorrido } from "./tipos.ts";
import aiDirecto from "./ai-directo.ts";
import taller from "./taller.ts";

export const RECORRIDOS: Recorrido[] = [taller, aiDirecto];

export type RecorridoArmado = Recorrido & { lista: Nivel[] };

/** Junta el recorrido con el catálogo y aplica los ajustes. Falla si nombra un nivel que no existe. */
export function armarRecorrido(r: Recorrido, catalogo: Nivel[] = CATALOGO): RecorridoArmado {
  const lista = r.niveles.map((ref) => {
    const id = typeof ref === "string" ? ref : ref.id;
    const base = catalogo.find((n) => n.id === id);
    if (!base) throw new Error(`El recorrido "${r.id}" usa el nivel "${id}", que no está en el catálogo`);
    return typeof ref === "string" ? base : { ...base, ...ref.ajustes };
  });
  return { ...r, lista };
}

export function recorridoPorId(id: string): RecorridoArmado {
  const r = RECORRIDOS.find((x) => x.id === id);
  if (!r) throw new Error(`Recorrido desconocido: ${id}. Los que hay: ${RECORRIDOS.map((x) => x.id).join(", ")}`);
  return armarRecorrido(r);
}

// NEXT_PUBLIC_ para que el navegador (la terminal) y el servidor usen el mismo recorrido.
export const RECORRIDO_ACTIVO: RecorridoArmado = recorridoPorId(process.env.NEXT_PUBLIC_RECORRIDO || "taller");

/** Llaves que tiene un chico que está en `id`: las iniciales más las de todos los niveles hasta ahí. */
export function llavesEn(r: RecorridoArmado, id: string): Llave[] {
  const i = r.lista.findIndex((n) => n.id === id);
  const hasta = i >= 0 ? r.lista.slice(0, i + 1) : [];
  return Array.from(new Set([...(r.llavesIniciales ?? []), ...hasta.flatMap((n) => n.desbloquea)]));
}
