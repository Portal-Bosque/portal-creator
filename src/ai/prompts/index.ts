import { nivelPorId, rango } from "@/game/levels";
import { PROMPT_BASE } from "./base";
import { PROMPTS_MODO } from "./modos";

export type ContextoPrompt = {
  nombre: string;
  nivel: string;
  puntos: number;
  desbloqueos: string[];
  /** Reglas y cajas actuales del juego del chico, para que la AI proponga sobre lo que ya tiene. */
  juego?: unknown;
};

/** Arma el system prompt final por capas: base + modo del nivel + contexto del chico. */
export function armarPrompt(ctx: ContextoPrompt): string {
  const nivel = nivelPorId(ctx.nivel);
  const modo = nivel.prompt ? PROMPTS_MODO[nivel.prompt] : undefined;
  const comandos = ctx.desbloqueos.filter((l) => l.startsWith("cmd:")).map((l) => l.slice(4));

  return [
    PROMPT_BASE,
    modo,
    `Contexto del chico:
- Se llama ${ctx.nombre}. Nivel: ${nivel.titulo}. Rango: ${rango(ctx.puntos)}.
- Objetivo del nivel: ${nivel.objetivo}
- Comandos que conoce: ${comandos.join(", ")}. No uses comandos que no conoce.`,
    ctx.juego ? `Su juego ahora:\n${JSON.stringify(ctx.juego, null, 2)}` : undefined,
  ]
    .filter(Boolean)
    .join("\n\n");
}
