import { and, eq } from "drizzle-orm";
import { usuarioActual } from "@/lib/auth/dal";
import { db, schema } from "@/db";
import { exportarNotas, exportarNotasDeClase } from "@/game/notas";

const columnas = { texto: schema.notas.texto, nivel: schema.notas.nivel, creadaEn: schema.notas.creadaEn };

function archivo(cuerpo: string, nombre: string, formato: "md" | "txt") {
  return new Response(cuerpo, {
    headers: {
      "content-type": `${formato === "md" ? "text/markdown" : "text/plain"}; charset=utf-8`,
      "content-disposition": `attachment; filename="${nombre.replace(/[^a-z0-9_-]/gi, "")}.${formato}"`,
      "cache-control": "no-store",
    },
  });
}

/**
 * Descarga notas: /api/notas/exportar?formato=md (o txt).
 *  - Sin más parámetros: las notas del chico que tiene la sesión.
 *  - ?usuario=<usuario>: solo docentes, y solo chicos de su misma clase.
 *  - ?clase=1: solo docentes, todas las notas de su clase en un archivo.
 */
export async function GET(req: Request) {
  const usuario = await usuarioActual();
  if (!usuario) return new Response("Sin sesión", { status: 401 });
  const q = new URL(req.url).searchParams;
  const formato = q.get("formato") === "txt" ? "txt" : "md";
  const pedido = q.get("usuario")?.toLowerCase();

  if (q.get("clase") || (pedido && pedido !== usuario.usuario)) {
    if (usuario.rol !== "docente" || !usuario.claseId) return new Response("Solo docentes", { status: 403 });
    const [clase] = await db().select({ nombre: schema.clases.nombre }).from(schema.clases).where(eq(schema.clases.id, usuario.claseId));
    const chicos = await db()
      .select({ id: schema.usuarios.id, usuario: schema.usuarios.usuario, nombre: schema.usuarios.nombreVisible })
      .from(schema.usuarios)
      .where(and(eq(schema.usuarios.claseId, usuario.claseId), eq(schema.usuarios.rol, "chico")));
    if (q.get("clase")) {
      const grupos = await Promise.all(chicos.map(async (c) => ({ nombre: c.nombre, notas: await db().select(columnas).from(schema.notas).where(eq(schema.notas.usuarioId, c.id)) })));
      return archivo(exportarNotasDeClase(grupos, clase?.nombre ?? "", formato), "notas-de-la-clase", formato);
    }
    const chico = chicos.find((c) => c.usuario === pedido);
    if (!chico) return new Response("No encontrado", { status: 404 });
    const notas = await db().select(columnas).from(schema.notas).where(eq(schema.notas.usuarioId, chico.id));
    return archivo(exportarNotas(notas, chico.nombre, formato), `notas-${chico.usuario}`, formato);
  }

  const notas = await db().select(columnas).from(schema.notas).where(eq(schema.notas.usuarioId, usuario.id));
  return archivo(exportarNotas(notas, usuario.nombreVisible, formato), `mis-notas-${usuario.usuario}`, formato);
}
