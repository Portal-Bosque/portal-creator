/**
 * Qué es un nivel. Cada nivel vive en su propio archivo en src/game/niveles/catalogo/ y
 * exporta una sola definición. Cómo agregar uno: docs/niveles.md.
 */
import type { Guion } from "../guion/tipos.ts";
import type { ParteDelPedido } from "../pedidometro.ts";

/**
 * Una llave abre algo en la terminal. El chico tiene la suma de las llaves de los niveles
 * que pasó, así los comandos se van "descubriendo".
 */
export type Llave =
  | `cmd:${string}` // un comando de la terminal: "cmd:repetir"
  | `modo:${string}` // "modo:ai" prende PORTAL, "modo:libre" el chat abierto
  | `herramienta:${string}` // lo que la AI puede generar: "herramienta:sprite"
  | `premio:${string}`; // cosméticos: "premio:monitor-ambar"

/** En qué parte del recorrido está. Sirve para elegir pantalla y para agrupar en el panel docente. */
export type Etapa = "comandos" | "ai" | "assets" | "creador";

/**
 * Lo que la terminal mide sola mientras el chico programa (en `stats` del estado de la tortuga).
 * Para sumar una medida nueva hay que tocar el engine (src/game/tortuga/terminal.html) y esta lista.
 */
export const MEDIDAS = {
  movs: "movimientos o giros de la tortuga",
  colores: "colores distintos usados",
  conteos: "cantidades de vueltas distintas usadas en repetir",
  reps: "veces que usó repetir",
  sets: "veces que creó o cambió una caja",
  setsBucle: "veces que cambió una caja adentro de un repetir",
  sis: "veces que usó si",
  sinos: "veces que usó si con sino",
  borde: "veces que usó tocando_borde",
  defs: "palabras nuevas enseñadas con aprender",
  llamadas: "veces que usó sus palabras nuevas",
} as const;
export type Medida = keyof typeof MEDIDAS;

/**
 * Qué tiene que pasar para subir de nivel. Todas son datos: el engine no sabe de niveles.
 * `texto` es lo que ve el chico en `pista` (si falta, se arma uno solo).
 * - medida: algo que la terminal cuenta sola (ver MEDIDAS).
 * - contador: algo que se avisa al servidor por nombre (reglas_viborita, predicciones...).
 * - desafio: una figura de src/game/desafios con al menos esas estrellas.
 * Las evalúa el servidor (src/game/progression.ts); la terminal las muestra y festeja al toque.
 */
export type Condicion =
  | { tipo: "medida"; medida: Medida; minimo: number; texto?: string }
  | { tipo: "contador"; nombre: string; minimo: number; texto?: string }
  | { tipo: "desafio"; id: string; estrellas: number; texto?: string };

/** Modos de PORTAL. Cada uno tiene sus instrucciones en src/ai/prompts/modos.ts. */
export type ModoAI = "preguntar" | "detective" | "assets" | "libre";

/** Herramientas que la AI puede usar en un nivel. Definidas en src/ai/herramientas.ts. */
export type HerramientaAI = "proponerRegla" | "repreguntar" | "crearSprite" | "crearSonido" | "crearMusica";

/** Cómo se comporta PORTAL en el nivel. Si un nivel no tiene `ai`, no hay AI en ese nivel. */
export type ConfigAI = {
  modo: ModoAI;
  /** Instrucciones extra solo para este nivel, que se suman a las del modo. */
  instrucciones?: string;
  /** Las herramientas que se le ofrecen al modelo. Si una necesita llave (crearSprite), también se chequea. */
  herramientas: HerramientaAI[];
  /**
   * Cómo predice el chico antes de usar una propuesta:
   * "opciones" = elige entre 3 (la AI genera 1 correcta y 2 creíbles), "libre" = la escribe.
   */
  prediccion?: "opciones" | "libre";
  /** Partes que tiene que tener un buen pedido. La terminal prende el medidor y PORTAL repregunta lo que falte. */
  pedidometro?: ParteDelPedido[];
};

export type Nivel = {
  /** Único y estable: se guarda en la base. Si lo cambiás, los chicos que estaban ahí se pierden. */
  id: string;
  etapa: Etapa;
  titulo: string;
  /** Lo que ve el chico en `pista`. Una o dos oraciones, en vos. */
  objetivo: string;
  /** Para el equipo: qué se aprende acá y por qué el nivel está armado así. No lo ve el chico. */
  paraQue: string;
  /** Llaves que se suman al entrar a este nivel. */
  desbloquea: Llave[];
  /** Todas se tienen que cumplir. Vacío = el nivel no se pasa (el último del recorrido). */
  paraPasar: Condicion[];
  puntosAlPasar: number;
  /** Lo que pasa en la terminal la primera vez que el chico llega a este nivel. */
  intro?: Guion;
  ai?: ConfigAI;
  /** Desafíos de figuras (ids de src/game/desafios) que se abren en este nivel. */
  desafios?: string[];
};

/** Ayuda de tipos para escribir un nivel: `export default definirNivel({ ... })`. */
export const definirNivel = (n: Nivel): Nivel => n;
