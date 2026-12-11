/**
 * Los comandos que existen en el engine. Un nivel los abre con llaves `cmd:<nombre>`.
 * - COMANDOS_TORTUGA: los de la terminal (definidos en CMDS de src/game/tortuga/terminal.html).
 *   Un test revisa que esta lista y la del HTML sean iguales.
 * - COMANDOS_PORTAL: los que suma PORTAL (src/game/tortuga/portal-ai.ts).
 * El validador de niveles avisa si un nivel abre un comando que no está acá.
 */
export const COMANDOS_TORTUGA = [
  "ayuda", "avanzar", "retroceder", "derecha", "izquierda", "color", "limpiar", "pista",
  "repetir", "levantar", "bajar", "grosor", "centro",
  "variable", "escribir", "variables", "velocidad",
  "si", "tocando_borde", "azar",
  "por_siempre", "aprender", "esperar",
  "sonido", "desafio", "forma", "monitor",
  "juego", "reglas", "regla", "borrar_regla", "crecer", "perder_vida", "nueva_manzana", "fin_del_juego", "bip", "pausa", "salir",
] as const;

export const COMANDOS_PORTAL = ["preguntar", "chispas", "detective", "crear"] as const;

export const COMANDOS = new Set<string>([...COMANDOS_TORTUGA, ...COMANDOS_PORTAL]);

/** Premios cosméticos que el engine sabe mostrar: `premio:<tipo>-<valor>`. */
export const PREMIOS_TORTUGA = {
  forma: ["nave", "tortuga", "estrella"],
  monitor: ["ambar", "blanco"],
} as const;
