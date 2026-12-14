import { z } from "zod";
import { count, eq } from "drizzle-orm";
import { usuarioActual } from "@/lib/auth/dal";
import { db, schema } from "@/db";
import { obtenerProgreso } from "@/game/progression";
import { MAX_NOTAS_POR_USUARIO, MAX_TEXTO_NOTA } from "@/game/notas";

const columnas = {
  id: schema.notas.id,
  texto: schema.notas.texto,
  nivel: schema.notas.nivel,
  creadaEn: schema.notas.creadaEn,
};

/** Las notas del chico, de la más vieja a la más nueva. Solo las suyas: el filtro es por la sesión. */
export async function GET() {
  const usuario = await usuarioActual();
  if (!usuario) return new Response("Sin sesión", { status: 401 });
  const notas = await db().select(columnas).from(schema.notas).where(eq(schema.notas.usuarioId, usuario.id)).orderBy(schema.notas.creadaEn);
  return Response.json({ notas });
}

/** Guarda una nota nueva. El nivel lo pone el servidor, no el navegador. */
export async function POST(req: Request) {
  const usuario = await usuarioActual();
  if (!usuario) return new Response("Sin sesión", { status: 401 });
  const p = z.object({ texto: z.string().trim().min(1).max(MAX_TEXTO_NOTA) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ ok: false, mensaje: `La nota tiene que tener entre 1 y ${MAX_TEXTO_NOTA} letras.` }, { status: 400 });
  const [{ total }] = await db().select({ total: count() }).from(schema.notas).where(eq(schema.notas.usuarioId, usuario.id));
  if (total >= MAX_NOTAS_POR_USUARIO) return Response.json({ ok: false, mensaje: "Ya tenés muchas notas. Borrá alguna vieja." }, { status: 409 });
  const { nivel } = await obtenerProgreso(usuario.id);
  const [nota] = await db().insert(schema.notas).values({ usuarioId: usuario.id, texto: p.data.texto, nivel }).returning(columnas);
  return Response.json({ ok: true, nota });
}
