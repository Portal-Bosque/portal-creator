import { z } from "zod";

/**
 * Eventos que manda la terminal al servidor. El servidor es la fuente de verdad del
 * progreso: decide cuándo se sube de nivel y qué se desbloquea.
 */
export const EventoJuego = z.discriminatedUnion("tipo", [
  z.object({ tipo: z.literal("comando"), comando: z.string().max(40), ok: z.boolean() }),
  z.object({ tipo: z.literal("contador"), nombre: z.string().max(40), delta: z.number().int().min(1).max(10).default(1) }),
  z.object({
    tipo: z.literal("desafio"),
    id: z.string().max(40),
    estrellas: z.number().int().min(1).max(3),
    comandos: z.number().int().min(0).optional(),
  }),
]);
export type EventoJuego = z.infer<typeof EventoJuego>;
