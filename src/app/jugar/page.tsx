import { randomUUID } from "node:crypto";
import { requerirUsuario } from "@/lib/auth/dal";
import { nivelPorId } from "@/game/levels";
import { obtenerProgreso } from "@/game/progression";
import { salir } from "../entrar/actions";
import { Terminal } from "./terminal";

export default async function Jugar() {
  const usuario = await requerirUsuario();
  const p = await obtenerProgreso(usuario.id);
  const etapa = nivelPorId(p.nivel).etapa;

  const barra = (
    <header className="flex justify-between items-center px-3 text-base opacity-80">
      <span>{usuario.nombreVisible}</span>
      <form action={salir}>
        <button className="hover:opacity-100">[salir]</button>
      </form>
    </header>
  );

  // Etapa 1: la Terminal Tortuga (con VIBORITA), con el progreso guardado en la base.
  // TODO (T6): cuando se desbloquee el modo AI, sumar `preguntar` y pasar a la terminal nueva.
  if (etapa === "comandos") {
    return (
      <main className="flex-1 flex flex-col h-dvh">
        {barra}
        <iframe src="/jugar/tortuga" title="Terminal Tortuga" className="flex-1 w-full border-0" />
      </main>
    );
  }

  return (
    <main className="flex-1 flex flex-col p-4 max-w-4xl w-full mx-auto">
      {barra}
      <Terminal
        // TODO (tarea T5): retomar la última conversación en vez de abrir una nueva cada vez.
        conversacionId={randomUUID()}
        inicial={{ nombre: usuario.nombreVisible, nivel: p.nivel, puntos: p.puntos, desbloqueos: p.desbloqueos }}
      />
    </main>
  );
}
