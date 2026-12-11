import { generateText, isStepCount, type ModelMessage } from "ai";
import { z } from "zod";
import { db, schema } from "@/db";
import { usuarioActual } from "@/lib/auth/dal";
import { obtenerProgreso } from "@/game/progression";
import { nivelPorId } from "@/game/levels";
import { armarPrompt } from "@/ai/prompts";
import { herramientasPara } from "@/ai/herramientas";
import { consumirCupo, cupoRestante, sumarTokens } from "@/ai/limites";
import { MODELO } from "@/ai/modelo";

export const maxDuration = 60;

const Cuerpo = z.object({
  pedido: z.string().min(1).max(400),
  /** Lo último que se dijeron, para que PORTAL entienda una respuesta a su repregunta. */
  historial: z
    .array(z.object({ rol: z.enum(["chico", "portal"]), texto: z.string().max(800) }))
    .max(8)
    .default([]),
});

/**
 * PORTAL para la Terminal Tortuga: una respuesta por pedido, sin streaming, en JSON.
 * Devuelve el texto y, si la AI usó una herramienta, la propuesta de regla o la repregunta,
 * para que la terminal las dibuje como tarjetas. Gasta una chispa (cupo de mensajes del día).
 */
export async function POST(req: Request) {
  const usuario = await usuarioActual();
  if (!usuario) return new Response("Sin sesión", { status: 401 });

  const progreso = await obtenerProgreso(usuario.id);
  const nivel = nivelPorId(progreso.nivel);
  if (!progreso.desbloqueos.includes("modo:ai") || !nivel.ai) {
    return Response.json({ ok: false, mensaje: "PORTAL todavía está dormida. Seguí avanzando." }, { status: 403 });
  }
  const p = Cuerpo.safeParse(await req.json());
  if (!p.success) return Response.json({ ok: false, mensaje: "No entendí el pedido." }, { status: 400 });
  if (!(await consumirCupo(usuario.id, "mensajes"))) {
    return Response.json({ ok: false, mensaje: "Se te terminaron las chispas de hoy. ¡Mañana hay más!", chispas: 0 }, { status: 429 });
  }

  const todas = herramientasPara(usuario.id, progreso.desbloqueos, nivel);
  // En la terminal, los dibujos se piden con `crear sprite`: acá PORTAL solo propone y repregunta.
  const tools = {
    ...("proponerRegla" in todas && { proponerRegla: todas.proponerRegla }),
    ...("repreguntar" in todas && { repreguntar: todas.repreguntar }),
  };

  const messages: ModelMessage[] = [
    ...p.data.historial.map((m) => ({ role: m.rol === "chico" ? ("user" as const) : ("assistant" as const), content: m.texto })),
    { role: "user", content: p.data.pedido },
  ];

  const r = await generateText({
    model: MODELO,
    instructions:
      armarPrompt({
        nombre: usuario.nombreVisible,
        nivel: progreso.nivel,
        puntos: progreso.puntos,
        desbloqueos: progreso.desbloqueos,
        juego: progreso.estado?.juego,
        pedido: p.data.pedido,
      }) +
      "\n\nEstás dentro de una terminal: respondé en texto plano, sin markdown. Si usás una herramienta, agregá como mucho una oración de texto.",
    messages,
    tools,
    stopWhen: isStepCount(1),
  });

  const llamada = (nombre: string) => r.toolCalls.find((t) => t.toolName === nombre)?.input as Record<string, unknown> | undefined;
  const propuesta = llamada("proponerRegla");
  const repregunta = llamada("repreguntar");

  await sumarTokens(usuario.id, r.usage.inputTokens ?? 0, r.usage.outputTokens ?? 0);
  await db()
    .insert(schema.eventos)
    .values({
      usuarioId: usuario.id,
      tipo: "ai",
      nivel: progreso.nivel,
      datos: { pedido: p.data.pedido, texto: r.text, propuesta, repregunta },
    });

  return Response.json({
    ok: true,
    texto: r.text.trim(),
    propuesta: propuesta ?? null,
    repregunta: repregunta ?? null,
    chispas: (await cupoRestante(usuario.id, "mensajes")).quedan,
  });
}
