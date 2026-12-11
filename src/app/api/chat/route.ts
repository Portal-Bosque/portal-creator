import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  isStepCount,
  streamText,
  toUIMessageStream,
  validateUIMessages,
  type UIMessage,
} from "ai";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { usuarioActual } from "@/lib/auth/dal";
import { obtenerProgreso } from "@/game/progression";
import { nivelPorId } from "@/game/levels";
import { armarPrompt } from "@/ai/prompts";
import { herramientasPara } from "@/ai/herramientas";
import { consumirCupo, sumarTokens } from "@/ai/limites";
import { MODELO } from "@/ai/modelo";

export const maxDuration = 60;

const Cuerpo = z.object({
  conversacionId: z.string().uuid(),
  mensaje: z.custom<UIMessage>(),
});

/**
 * Modo AI. Solo responde si el chico tiene la llave "modo:ai".
 * El cliente manda solo el último mensaje; el historial se lee de la DB.
 */
export async function POST(req: Request) {
  const usuario = await usuarioActual();
  if (!usuario) return new Response("Sin sesión", { status: 401 });

  const progreso = await obtenerProgreso(usuario.id);
  if (!progreso.desbloqueos.includes("modo:ai")) {
    return new Response("El modo AI todavía está bloqueado", { status: 403 });
  }
  if (!(await consumirCupo(usuario.id, "mensajes"))) {
    return new Response("Llegaste al límite de mensajes de hoy", { status: 429 });
  }

  const { conversacionId, mensaje } = Cuerpo.parse(await req.json());
  const [conv] = await db().select().from(schema.conversaciones).where(eq(schema.conversaciones.id, conversacionId));
  if (conv && conv.usuarioId !== usuario.id) return new Response("No es tuya", { status: 403 });
  if (!conv) await db().insert(schema.conversaciones).values({ id: conversacionId, usuarioId: usuario.id });

  const anteriores = await db()
    .select()
    .from(schema.mensajes)
    .where(eq(schema.mensajes.conversacionId, conversacionId))
    .orderBy(asc(schema.mensajes.creadoEn));

  const nivel = nivelPorId(progreso.nivel);
  if (!nivel.ai) return new Response("En este nivel PORTAL está descansando", { status: 403 });
  const tools = herramientasPara(usuario.id, progreso.desbloqueos, nivel);
  const pedido = mensaje.parts?.map((p) => (p.type === "text" ? p.text : "")).join(" ");
  const mensajes = await validateUIMessages({
    messages: [
      ...anteriores.map((m) => ({ id: m.id, role: m.rol, parts: m.partes }) as UIMessage),
      mensaje,
    ],
    tools,
  });

  const result = streamText({
    model: MODELO,
    instructions: armarPrompt({
      nombre: usuario.nombreVisible,
      nivel: progreso.nivel,
      puntos: progreso.puntos,
      desbloqueos: progreso.desbloqueos,
      juego: progreso.estado?.juego,
      pedido,
    }),
    messages: await convertToModelMessages(mensajes),
    tools,
    stopWhen: isStepCount(4),
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({
      stream: result.stream,
      originalMessages: mensajes,
      onEnd: async ({ messages }) => {
        const nuevos = messages.slice(anteriores.length);
        if (nuevos.length) {
          await db()
            .insert(schema.mensajes)
            .values(nuevos.map((m) => ({ id: m.id, conversacionId, rol: m.role, partes: m.parts })))
            .onConflictDoNothing();
        }
        const uso = await result.usage;
        await sumarTokens(usuario.id, uso.inputTokens ?? 0, uso.outputTokens ?? 0);
        await db()
          .insert(schema.eventos)
          .values({ usuarioId: usuario.id, tipo: "ai", nivel: progreso.nivel, datos: { conversacionId } });
      },
    }),
  });
}
