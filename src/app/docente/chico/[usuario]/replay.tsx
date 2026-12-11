"use client";
import { useEffect, useRef, useState } from "react";
import type { EventoTerminal } from "@/observabilidad/consultas";
import { hora } from "@/observabilidad/formato";

const COLOR: Record<string, string> = {
  ok: "text-fosforo",
  tenue: "text-[#5cc785]",
  error: "text-[#ff5f57] [text-shadow:none]",
  descubre: "text-[#ffb52e] [text-shadow:none]",
};
const color = (clase: string) => clase.split(" ").map((c) => COLOR[c]).find(Boolean) ?? "text-[#5cc785]";

/** La pausa más larga que muestra la reproducción entre dos comandos (el resto se comprime). */
const PAUSA_MAX = 1500;

/**
 * La terminal del chico tal como la vio: lo que envió con Enter y lo que la terminal le contestó.
 * "Reproducir" la muestra de a un comando, con las pausas comprimidas.
 */
export function Replay({ eventos, enVivo }: { eventos: EventoTerminal[]; enVivo: boolean }) {
  const [hasta, setHasta] = useState<number | null>(null); // null = todo
  const caja = useRef<HTMLDivElement>(null);
  const visibles = hasta === null ? eventos : eventos.slice(0, hasta);

  useEffect(() => {
    if (hasta === null) return;
    const gap = hasta > 0 && hasta < eventos.length ? new Date(eventos[hasta].t).getTime() - new Date(eventos[hasta - 1].t).getTime() : 0;
    const id = setTimeout(() => setHasta(hasta >= eventos.length ? null : hasta + 1), hasta === 0 ? 300 : Math.min(Math.max(gap / 10, 150), PAUSA_MAX));
    return () => clearTimeout(id);
  }, [hasta, eventos]);

  useEffect(() => {
    caja.current?.scrollTo({ top: caja.current.scrollHeight });
  }, [visibles.length]);

  return (
    <section className="flex flex-col flex-1 min-h-0 border-4 border-double border-[#5cc785]">
      <div className="flex justify-between items-center px-3 py-1 border-b border-[#5cc785]/50 text-sm">
        <span>═ TERMINAL ═ {enVivo && hasta === null && <span className="text-[#ffb52e]">● en vivo</span>}</span>
        <span className="flex gap-3">
          {hasta === null ? (
            <button onClick={() => setHasta(0)} disabled={eventos.length === 0}>
              [▶ reproducir]
            </button>
          ) : (
            <>
              <span className="opacity-70">
                {hasta}/{eventos.length}
              </span>
              <button onClick={() => setHasta(null)}>[■ ver todo]</button>
            </>
          )}
        </span>
      </div>
      <div ref={caja} className="flex-1 min-h-0 overflow-y-auto px-3 py-2 font-mono leading-tight">
        {eventos.length === 0 && <div className="opacity-60">No hay actividad este día.</div>}
        {visibles.map((e, i) =>
          e.tipo === "sesion" ? (
            <div key={i} className="text-[#ffb52e] [text-shadow:none] my-1">
              ─── {hora(e.t)} entró a la terminal ───
            </div>
          ) : (
            <div key={i} className="grid grid-cols-[5.5rem_1fr] gap-x-2">
              {e.lineas.map(([clase, texto], j) => (
                <div key={j} className="contents">
                  <span className="opacity-40 text-sm select-none">{j === 0 ? hora(e.t) : ""}</span>
                  <span className={`whitespace-pre-wrap break-words ${color(clase)}`}>{texto}</span>
                </div>
              ))}
            </div>
          ),
        )}
      </div>
    </section>
  );
}
