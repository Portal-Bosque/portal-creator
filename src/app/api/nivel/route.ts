import { z } from "zod";
import { usuarioActual } from "@/lib/auth/dal";
import { desbloquearHasta } from "@/game/progression";
import { NIVELES, nivelPorId } from "@/game/levels";

/**
 * Solo docentes: se lleva a sí mismo a cualquier nivel del recorrido, para probar.
 * Desde la terminal: `ir_nivel n8-sprites` (o el número: `ir_nivel 8`).
 */
export async function POST(req: Request) {
  const usuario = await usuarioActual();
  if (!usuario) return new Response("Sin sesión", { status: 401 });
  if (usuario.rol !== "docente") return new Response("Solo docentes", { status: 403 });
  const p = z.object({ nivel: z.string().max(40) }).safeParse(await req.json());
  if (!p.success) return new Response("Pedido inválido", { status: 400 });
  const id = /^\d+$/.test(p.data.nivel) ? NIVELES[Number(p.data.nivel)]?.id : p.data.nivel;
  if (!id) return Response.json({ ok: false, mensaje: `Los niveles van de 0 a ${NIVELES.length - 1}.` }, { status: 400 });
  try {
    nivelPorId(id);
  } catch {
    return Response.json({ ok: false, mensaje: `No existe el nivel ${id}.` }, { status: 400 });
  }
  await desbloquearHasta(usuario.id, id);
  return Response.json({ ok: true, nivel: id });
}
