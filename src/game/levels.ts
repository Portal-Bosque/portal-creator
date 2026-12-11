/**
 * La progresión del juego, definida como datos.
 *
 * Etapa 1 (comandos): los comandos son fijos y se ejecutan en el navegador, sin AI.
 *   Es la Terminal Tortuga + VIBORITA que ya existe en terminal-tortuga/index.html.
 * Etapa 2 (ai): se desbloquea el modo AI. La AI propone, el chico lee, predice y decide.
 * Etapa 3 (assets): la AI genera sprites, sonidos y música, y el chico itera el pedido.
 * Etapa 4 (creador): chat libre con la AI para armar su propio juego.
 *
 * Para agregar o reordenar niveles se toca solo este archivo. La DB guarda el id del
 * nivel actual, los puntos, las llaves desbloqueadas y contadores (ver src/db/schema.ts).
 */

export type Llave =
  | `cmd:${string}` // un comando de la terminal
  | `modo:${string}` // "modo:ai", "modo:libre"
  | `herramienta:${string}` // tools que la AI puede usar: "herramienta:sprite"...
  | `premio:${string}`; // cosméticos: "premio:monitor-ambar"

export type Etapa = "comandos" | "ai" | "assets" | "creador";

/** Qué tiene que pasar para subir de nivel. Se evalúa en el servidor (src/game/progression.ts). */
export type Condicion =
  | { tipo: "contador"; nombre: string; minimo: number } // ej. comandos distintos usados
  | { tipo: "desafio"; id: string; estrellas: number };

export type Nivel = {
  id: string;
  etapa: Etapa;
  titulo: string;
  /** Lo que ve el chico en `pista`. */
  objetivo: string;
  desbloquea: Llave[];
  paraPasar: Condicion[];
  puntosAlPasar: number;
  /** Instrucciones extra para el asistente en este nivel (src/ai/prompts/niveles.ts). */
  prompt?: string;
};

export const NIVELES: Nivel[] = [
  // ── Etapa 1: comandos fijos ───────────────────────────────────────────────
  {
    id: "n0-tortuga",
    etapa: "comandos",
    titulo: "La tortuga",
    objetivo: "Mové la tortuga y dibujá. Probá 25 comandos.",
    desbloquea: ["cmd:ayuda", "cmd:avanzar", "cmd:retroceder", "cmd:derecha", "cmd:izquierda", "cmd:color", "cmd:limpiar", "cmd:pista"],
    paraPasar: [{ tipo: "contador", nombre: "comandos", minimo: 25 }],
    puntosAlPasar: 20,
  },
  {
    id: "n1-repetir",
    etapa: "comandos",
    titulo: "Repetir",
    objetivo: "Dibujá un cuadrado usando repetir.",
    desbloquea: ["cmd:repetir", "cmd:desafio", "premio:forma-nave"],
    paraPasar: [{ tipo: "desafio", id: "cuadrado", estrellas: 3 }],
    puntosAlPasar: 20,
  },
  {
    id: "n2-cajas",
    etapa: "comandos",
    titulo: "Cajas (variables)",
    objetivo: "Guardá un número en una caja y usala para dibujar la espiral.",
    desbloquea: ["cmd:caja", "premio:monitor-ambar"],
    paraPasar: [{ tipo: "desafio", id: "espiral", estrellas: 1 }],
    puntosAlPasar: 20,
  },
  {
    id: "n3-si",
    etapa: "comandos",
    titulo: "Si",
    objetivo: "Hacé que la tortuga decida sola con si.",
    desbloquea: ["cmd:si", "cmd:azar", "premio:forma-tortuga"],
    paraPasar: [{ tipo: "contador", nombre: "reglas_si", minimo: 3 }],
    puntosAlPasar: 20,
  },
  {
    id: "n4-bucle",
    etapa: "comandos",
    titulo: "Para siempre",
    objetivo: "Enseñale una palabra nueva a la tortuga con aprender.",
    desbloquea: ["cmd:por_siempre", "cmd:aprender", "cmd:esperar", "premio:monitor-blanco"],
    paraPasar: [{ tipo: "contador", nombre: "palabras_aprendidas", minimo: 1 }],
    puntosAlPasar: 20,
  },
  {
    id: "n5-viborita",
    etapa: "comandos",
    titulo: "VIBORITA.EXE",
    objetivo: "Cambiá el juego: escribí 3 reglas propias para la viborita.",
    desbloquea: ["cmd:juego", "cmd:reglas", "cmd:regla", "premio:forma-estrella"],
    paraPasar: [{ tipo: "contador", nombre: "reglas_viborita", minimo: 3 }],
    puntosAlPasar: 30,
  },

  // ── Etapa 2: la AI propone, el chico decide ───────────────────────────────
  {
    id: "n6-preguntar",
    etapa: "ai",
    titulo: "Preguntale a la AI",
    objetivo: "Pedile una regla a la AI. Antes de usarla, decí qué creés que va a pasar. Hacelo 3 veces.",
    desbloquea: ["modo:ai", "cmd:preguntar"],
    paraPasar: [{ tipo: "contador", nombre: "predicciones", minimo: 3 }],
    puntosAlPasar: 30,
    prompt: "preguntar",
  },
  {
    id: "n7-detective",
    etapa: "ai",
    titulo: "Detective de errores",
    objetivo: "La AI también se equivoca. Encontrá el error en 3 propuestas.",
    desbloquea: ["cmd:detective"],
    paraPasar: [{ tipo: "contador", nombre: "errores_encontrados", minimo: 3 }],
    puntosAlPasar: 30,
    prompt: "detective",
  },

  // ── Etapa 3: assets con AI ────────────────────────────────────────────────
  {
    id: "n8-sprites",
    etapa: "assets",
    titulo: "Dibujos con AI",
    objetivo: "Creá el dibujo de tu personaje y mejoralo cambiando el pedido al menos una vez.",
    desbloquea: ["herramienta:sprite", "cmd:crear"],
    paraPasar: [{ tipo: "contador", nombre: "assets_iterados", minimo: 1 }],
    puntosAlPasar: 30,
    prompt: "assets",
  },
  {
    id: "n9-sonidos",
    etapa: "assets",
    titulo: "Sonidos y música",
    objetivo: "Ponele un sonido y una música a tu juego.",
    desbloquea: ["herramienta:sonido", "herramienta:musica"],
    paraPasar: [{ tipo: "contador", nombre: "sonidos_en_juego", minimo: 2 }],
    puntosAlPasar: 30,
    prompt: "assets",
  },

  // ── Etapa 4: creador ──────────────────────────────────────────────────────
  {
    id: "n10-mi-juego",
    etapa: "creador",
    titulo: "Mi juego",
    objetivo: "Armá tu propio juego. Probá, pedí feedback y mejoralo.",
    desbloquea: ["modo:libre"],
    paraPasar: [], // último nivel
    puntosAlPasar: 0,
    prompt: "libre",
  },
];

export const NIVEL_INICIAL = NIVELES[0].id;

export function nivelPorId(id: string): Nivel {
  const n = NIVELES.find((x) => x.id === id);
  if (!n) throw new Error(`Nivel desconocido: ${id}`);
  return n;
}

export function siguienteNivel(id: string): Nivel | null {
  const i = NIVELES.findIndex((x) => x.id === id);
  return i >= 0 && i < NIVELES.length - 1 ? NIVELES[i + 1] : null;
}

/** Todas las llaves de los niveles hasta `id` inclusive. */
export function llavesHasta(id: string): Llave[] {
  const i = NIVELES.findIndex((x) => x.id === id);
  return NIVELES.slice(0, i + 1).flatMap((n) => n.desbloquea);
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
