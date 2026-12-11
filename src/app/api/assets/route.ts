import { z } from "zod";
import { usuarioActual } from "@/lib/auth/dal";
import { tieneLlave } from "@/game/progression";
import { crearAsset } from "@/assets/servicio";

export const maxDuration = 60;

const Pedido = z.object({
  tipo: z.enum(["sprite", "sonido", "musica"]),
  prompt: z.string().min(3).max(300),
  nombre: z.string().max(30).optional(),
  versionDe: z.string().uuid().optional(),
});

/** `crear sprite ...` desde la terminal, sin pasar por el chat. */
export async function POST(req: Request) {
  const usuario = await usuarioActual();
  if (!usuario) return new Response("Sin sesión", { status: 401 });
  const p = Pedido.safeParse(await req.json());
  if (!p.success) return new Response("Pedido inválido", { status: 400 });
  if (!(await tieneLlave(usuario.id, `herramienta:${p.data.tipo}`))) {
    return new Response("Todavía no desbloqueaste esto", { status: 403 });
  }
  return Response.json(await crearAsset({ usuarioId: usuario.id, ...p.data }));
}
