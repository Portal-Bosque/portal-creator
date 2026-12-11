import { requerirUsuario } from "@/lib/auth/dal";
import { salir } from "../entrar/actions";

export default async function Jugar() {
  const usuario = await requerirUsuario();

  const barra = (
    <header className="flex justify-between items-center px-3 text-base opacity-80">
      <span>{usuario.nombreVisible}</span>
      <form action={salir}>
        <button className="hover:opacity-100">[salir]</button>
      </form>
    </header>
  );

  // Todo el recorrido se juega en la Terminal Tortuga (con VIBORITA). Desde que se desbloquea
  // el modo AI, PORTAL se suma ahí mismo (src/game/tortuga/portal-ai.ts), así el chico pide
  // reglas y dibujos para el mismo juego que viene programando.
  return (
    <main className="flex-1 flex flex-col h-dvh">
      {barra}
      <iframe src="/jugar/tortuga" title="Terminal Tortuga" className="flex-1 w-full border-0" />
    </main>
  );
}
