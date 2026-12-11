import { randomUUID } from "node:crypto";
import { requerirUsuario } from "@/lib/auth/dal";
import { obtenerProgreso } from "@/game/progression";
import { salir } from "../entrar/actions";
import { Terminal } from "./terminal";

export default async function Jugar() {
  const usuario = await requerirUsuario();
  const p = await obtenerProgreso(usuario.id);
  return (
    <main className="flex-1 flex flex-col p-4 max-w-4xl w-full mx-auto">
      <form action={salir} className="self-end">
        <button className="opacity-70 hover:opacity-100">[salir]</button>
      </form>
      <Terminal
        // TODO (tarea T5): retomar la última conversación en vez de abrir una nueva cada vez.
        conversacionId={randomUUID()}
        inicial={{ nombre: usuario.nombreVisible, nivel: p.nivel, puntos: p.puntos, desbloqueos: p.desbloqueos }}
      />
    </main>
  );
}
