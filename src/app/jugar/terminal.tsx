"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useRef, useState } from "react";
import { ejecutar, type Contexto } from "@/game/commands";
import type { EventoJuego } from "@/game/eventos";
import { nivelPorId, rango } from "@/game/levels";

/**
 * La pantalla principal: una terminal donde conviven los comandos fijos (se ejecutan acá,
 * en el navegador) y el asistente con AI (cuando está desbloqueado, vía /api/chat).
 * TODO (tarea T3): sumar el canvas de la tortuga y la viborita al lado de la terminal.
 */
export function Terminal({ inicial, conversacionId }: { inicial: Contexto; conversacionId: string }) {
  const [ctx, setCtx] = useState(inicial);
  const [lineas, setLineas] = useState<string[]>([`Hola, ${inicial.nombre}. Escribí ayuda para empezar.`]);
  const [entrada, setEntrada] = useState("");
  const abajo = useRef<HTMLDivElement>(null);

  const { messages, sendMessage, status } = useChat({
    id: conversacionId,
    transport: new DefaultChatTransport({
      api: "/api/chat",
      prepareSendMessagesRequest: ({ messages }) => ({
        body: { conversacionId, mensaje: messages[messages.length - 1] },
      }),
    }),
  });

  async function avisar(evento: EventoJuego) {
    const r = await fetch("/api/progreso", { method: "POST", body: JSON.stringify(evento) });
    if (!r.ok) return;
    const nuevo = await r.json();
    setCtx((c) => ({ ...c, nivel: nuevo.nivel, puntos: nuevo.puntos, desbloqueos: nuevo.desbloqueos }));
    if (nuevo.subio) {
      setLineas((l) => [...l, "", `*** ¡SUBISTE DE NIVEL! ${nivelPorId(nuevo.subio).titulo} ***`, ""]);
    }
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const linea = entrada;
    setEntrada("");
    const r = ejecutar(linea, ctx);
    setLineas((l) => (r.accion?.tipo === "limpiar" ? [] : [...l, `C:\\PORTAL>${linea}`, ...r.salida]));
    if (r.evento) void avisar(r.evento);

    const accion = r.accion;
    if (accion?.tipo === "ai") {
      void sendMessage({ text: accion.pedido });
    } else if (accion?.tipo === "crear") {
      setLineas((l) => [...l, `Creando ${accion.que}...`]);
      const res = await fetch("/api/assets", {
        method: "POST",
        body: JSON.stringify({ tipo: accion.que, prompt: accion.pedido }),
      });
      const j = res.ok ? await res.json() : { ok: false, mensaje: await res.text() };
      setLineas((l) => [...l, j.ok ? `Listo: ${j.url ?? "en camino..."}` : j.mensaje]);
    }
    requestAnimationFrame(() => abajo.current?.scrollIntoView());
  }

  return (
    <section className="flex-1 flex flex-col border border-fosforo p-3 min-h-[70vh]">
      <div className="flex-1 overflow-y-auto whitespace-pre-wrap">
        {lineas.map((l, i) => (
          <div key={i}>{l || "\u00a0"}</div>
        ))}
        {messages.map((m) => (
          <div key={m.id} className={m.role === "user" ? "opacity-70" : ""}>
            {m.role === "user" ? "TU> " : "PORTAL> "}
            {m.parts.map((p, i) => {
              if (p.type === "text") return <span key={i}>{p.text}</span>;
              // TODO (tarea T6): tarjeta de "regla propuesta" con el paso de predecir antes de probar.
              if (p.type.startsWith("tool-") && "input" in p) {
                return (
                  <pre key={i} className="border border-dashed border-fosforo my-1 p-1">
                    {JSON.stringify(p.input, null, 1)}
                  </pre>
                );
              }
              return null;
            })}
          </div>
        ))}
        {status === "submitted" && <div>PORTAL&gt; pensando...</div>}
        <div ref={abajo} />
      </div>
      <form onSubmit={enviar} className="flex gap-1">
        <span>C:\PORTAL&gt;</span>
        <input
          autoFocus
          value={entrada}
          onChange={(e) => setEntrada(e.target.value)}
          className="flex-1 bg-transparent outline-none"
          aria-label="comando"
        />
      </form>
      <footer className="border-t border-fosforo mt-2 pt-1 flex justify-between text-base">
        <span>{nivelPorId(ctx.nivel).titulo}</span>
        <span>
          {rango(ctx.puntos)} · {ctx.puntos} pts
        </span>
      </footer>
    </section>
  );
}
