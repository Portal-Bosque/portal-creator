import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { usuarioActual } from "@/lib/auth/dal";
import { db, schema } from "@/db";
import { MAX_TEXTO_NOTA } from "@/game/notas";

const dueña = (id: string, usuarioId: string) => and(eq(schema.notas.id, id), eq(schema.notas.usuarioId, usuarioId));
const esId = z.string().uuid();

/** Cambia el texto de una nota propia. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const usuario = await usuarioActual();
  if (!usuario) return new Response("Sin sesión", { status: 401 });
  const id = esId.safeParse((await params).id);
  const p = z.object({ texto: z.string().trim().min(1).max(MAX_TEXTO_NOTA) }).safeParse(await req.json().catch(() => null));
  if (!id.success || !p.success) return Response.json({ ok: false, mensaje: "Nota inválida." }, { status: 400 });
  const r = await db().update(schema.notas).set({ texto: p.data.texto, actualizadaEn: new Date() }).where(dueña(id.data, usuario.id)).returning({ id: schema.notas.id });
  return r.length ? Response.json({ ok: true }) : Response.json({ ok: false, mensaje: "No encuentro esa nota." }, { status: 404 });
}

/** Borra una nota propia. */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const usuario = await usuarioActual();
  if (!usuario) return new Response("Sin sesión", { status: 401 });
  const id = esId.safeParse((await params).id);
  if (!id.success) return Response.json({ ok: false, mensaje: "Nota inválida." }, { status: 400 });
  const r = await db().delete(schema.notas).where(dueña(id.data, usuario.id)).returning({ id: schema.notas.id });
  return r.length ? Response.json({ ok: true }) : Response.json({ ok: false, mensaje: "No encuentro esa nota." }, { status: 404 });
}
