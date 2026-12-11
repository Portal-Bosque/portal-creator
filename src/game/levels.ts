/**
 * La progresión que se juega ahora, armada desde el catálogo de niveles y el recorrido activo.
 *
 *   src/game/niveles/catalogo/   un archivo por nivel (qué enseña, qué desbloquea, su intro, su AI)
 *   src/game/recorridos/         versiones del juego: qué niveles y en qué orden
 *
 * Este archivo solo expone el recorrido activo al resto de la app, con la misma forma de
 * siempre (NIVELES, nivelPorId, siguienteNivel...). Cómo funciona todo: docs/niveles.md.
 */
import { CATALOGO } from "./niveles/index.ts";
import type { Nivel } from "./niveles/tipos.ts";
import { RECORRIDO_ACTIVO, llavesEn } from "./recorridos/index.ts";

export type { Condicion, ConfigAI, Etapa, Llave, ModoAI, Nivel } from "./niveles/tipos.ts";

export const RECORRIDO = RECORRIDO_ACTIVO;
export const NIVELES: Nivel[] = RECORRIDO.lista;
export const NIVEL_INICIAL = NIVELES[0].id;

/**
 * Busca primero en el recorrido (con sus ajustes) y si no, en el catálogo: un chico puede
 * estar en un nivel que el recorrido de hoy no usa, y no queremos que la app se rompa.
 */
export function nivelPorId(id: string): Nivel {
  const n = NIVELES.find((x) => x.id === id) ?? CATALOGO.find((x) => x.id === id);
  if (!n) throw new Error(`Nivel desconocido: ${id}`);
  return n;
}

/** Número de nivel para mostrar (0, 1, 2...). -1 si no está en el recorrido. */
export function numeroDeNivel(id: string): number {
  return NIVELES.findIndex((x) => x.id === id);
}

export function siguienteNivel(id: string): Nivel | null {
  const i = numeroDeNivel(id);
  return i >= 0 && i < NIVELES.length - 1 ? NIVELES[i + 1] : null;
}

/** Todas las llaves de un chico que está en `id`: las iniciales del recorrido más las de cada nivel hasta ese. */
export function llavesHasta(id: string) {
  return llavesEn(RECORRIDO, id);
}

export const RANGOS = [
  { nombre: "Aprendiz", desde: 0 },
  { nombre: "Programador/a", desde: 40 },
  { nombre: "Hacker", desde: 100 },
  { nombre: "Maestro/a Tortuga", desde: 180 },
  { nombre: "Creador/a", desde: 300 },
] as const;

export function rango(puntos: number) {
  return [...RANGOS].reverse().find((r) => puntos >= r.desde)!.nombre;
}
