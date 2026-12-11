/**
 * El catálogo: todos los niveles que existen. Que un nivel esté acá no quiere decir que se
 * juegue: eso lo decide el recorrido (src/game/recorridos). Para agregar un nivel nuevo,
 * creá su archivo en catalogo/ y sumalo a esta lista.
 */
import type { Nivel } from "./tipos.ts";
import n00 from "./catalogo/n00-tortuga.ts";
import n01 from "./catalogo/n01-repetir.ts";
import n02 from "./catalogo/n02-cajas.ts";
import n03 from "./catalogo/n03-si.ts";
import n04 from "./catalogo/n04-bucle.ts";
import n05 from "./catalogo/n05-viborita.ts";
import n06 from "./catalogo/n06-preguntar.ts";
import n07 from "./catalogo/n07-detective.ts";
import n08 from "./catalogo/n08-sprites.ts";
import n09 from "./catalogo/n09-sonidos.ts";
import n10 from "./catalogo/n10-mi-juego.ts";

export const CATALOGO: Nivel[] = [n00, n01, n02, n03, n04, n05, n06, n07, n08, n09, n10];

export * from "./tipos.ts";
