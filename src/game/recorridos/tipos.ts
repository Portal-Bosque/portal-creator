import type { Llave, Nivel } from "../niveles/tipos.ts";

/**
 * Un recorrido es una versión del juego: qué niveles se juegan y en qué orden.
 * Los niveles salen del catálogo (src/game/niveles). Un recorrido puede ajustar un nivel
 * sin tocar su archivo, por ejemplo para pedir menos reglas en una clase corta.
 */
export type Recorrido = {
  id: string;
  titulo: string;
  /** Para quién es y en qué se diferencia de los otros. */
  descripcion: string;
  niveles: (string | { id: string; ajustes: AjustesNivel })[];
  /** Llaves que el chico tiene desde el principio, para recorridos que no arrancan en la tortuga. */
  llavesIniciales?: Llave[];
};

/** Lo que un recorrido puede cambiarle a un nivel. El id y la etapa no se tocan. */
export type AjustesNivel = Partial<Omit<Nivel, "id" | "etapa">>;

export const definirRecorrido = (r: Recorrido): Recorrido => r;
