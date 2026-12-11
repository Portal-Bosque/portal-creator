import { usuarioActual } from "@/lib/auth/dal";
import { EventoJuego } from "@/game/eventos";
import { registrarEvento } from "@/game/progression";

/** La terminal avisa lo que pasó (comando, contador, desafío) y el servidor decide si sube de nivel. */
export async function POST(req: Request) {
  const usuario = await usuarioActual();
  if (!usuario) return new Response("Sin sesión", { status: 401 });
  const evento = EventoJuego.safeParse(await req.json());
  if (!evento.success) return new Response("Evento inválido", { status: 400 });
  return Response.json(await registrarEvento(usuario.id, evento.data));
}
