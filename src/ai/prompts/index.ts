import { nivelPorId, rango } from "@/game/levels";
import { medirPedido } from "@/game/pedidometro";
import { PROMPT_BASE } from "./base";
import { PROMPTS_MODO } from "./modos";

export type ContextoPrompt = {
  nombre: string;
  nivel: string;
  puntos: number;
  desbloqueos: string[];
  /** Reglas y cajas actuales del juego del chico, para que la AI proponga sobre lo que ya tiene. */
  juego?: unknown;
  /** El último pedido del chico, para avisarle a PORTAL qué partes le faltan según el pedidómetro del nivel. */
  pedido?: string;
};

/**
 * Arma el system prompt final por capas:
 *   1. base (tono, pedagogía y seguridad, igual para todos)
 *   2. modo del nivel (src/ai/prompts/modos.ts) + instrucciones propias del nivel (nivel.ai.instrucciones)
 *   3. cómo predice el chico y qué le falta a su pedido (pedidómetro)
 *   4. contexto del chico y su juego
 */
export function armarPrompt(ctx: ContextoPrompt): string {
  const nivel = nivelPorId(ctx.nivel);
  const ai = nivel.ai;
  const comandos = ctx.desbloqueos.filter((l) => l.startsWith("cmd:")).map((l) => l.slice(4));

  const prediccion =
    ai?.prediccion === "opciones"
      ? "Cuando propongas una regla, incluí en `opciones` 3 predicciones cortas: una correcta y dos creíbles pero equivocadas, mezcladas. No digas cuál es la correcta."
      : ai?.prediccion === "libre"
        ? "Cuando propongas una regla, no des opciones: pedile que escriba con sus palabras qué cree que va a pasar."
        : undefined;

  let pedidometro: string | undefined;
  if (ai?.pedidometro && ctx.pedido) {
    const { partes, faltan } = medirPedido(ctx.pedido, ai.pedidometro);
    const tiene = partes.filter((p) => p.prendida).map((p) => p.etiqueta);
    pedidometro =
      `Un buen pedido en este nivel dice: ${ai.pedidometro.map((p) => p.etiqueta).join(", ")}.\n` +
      `El medidor automático (aproximado) ve en el último pedido: ${tiene.join(", ") || "nada"}.` +
      (faltan.length
        ? `\nSi de verdad te falta información, usá repreguntar con UNA sola pregunta, por ejemplo: "${faltan[0].pregunta}".`
        : "");
  }

  return [
    PROMPT_BASE,
    ai ? PROMPTS_MODO[ai.modo] : undefined,
    ai?.instrucciones,
    prediccion,
    pedidometro,
    `Contexto del chico:
- Se llama ${ctx.nombre}. Nivel: ${nivel.titulo}. Rango: ${rango(ctx.puntos)}.
- Objetivo del nivel: ${nivel.objetivo}
- Comandos que conoce: ${comandos.join(", ")}. No uses comandos que no conoce.`,
    ctx.juego ? `Su juego ahora:\n${JSON.stringify(ctx.juego, null, 2)}` : undefined,
  ]
    .filter(Boolean)
    .join("\n\n");
}
