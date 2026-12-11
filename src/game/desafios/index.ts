/**
 * Todos los desafíos de figuras. Para agregar uno: copiá un archivo de catalogo/, cambiale el id,
 * sumalo acá y abrilo en un nivel con `desafios: ["mi-id"]`. El orden de esta lista es el número
 * que ve el chico (`desafio 1`, `desafio 2`...).
 */
import type { Desafio } from "./tipos.ts";
import d01 from "./catalogo/d01-cuadrado.ts";
import d02 from "./catalogo/d02-triangulo.ts";
import d03 from "./catalogo/d03-escalera.ts";
import d04 from "./catalogo/d04-hexagono.ts";
import d05 from "./catalogo/d05-estrella.ts";
import d06 from "./catalogo/d06-molinete.ts";
import d07 from "./catalogo/d07-espiral.ts";

export const DESAFIOS: Desafio[] = [d01, d02, d03, d04, d05, d06, d07];
export type { Desafio } from "./tipos.ts";
