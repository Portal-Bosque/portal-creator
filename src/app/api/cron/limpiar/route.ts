import { lt, sql } from "drizzle-orm";
import { db, schema } from "@/db";

/** Días que se guardan los eventos crudos. Los resúmenes por día quedan. */
const DIAS_EVENTOS = 90;

/** Vercel Cron lo llama una vez por día (ver vercel.json) con CRON_SECRET en el header. */
export async function GET(req: Request) {
  const secreto = process.env.CRON_SECRET;
  if (!secreto || req.headers.get("authorization") !== `Bearer ${secreto}`) {
    return new Response("No autorizado", { status: 401 });
  }
  const borrados = await db()
    .delete(schema.eventos)
    .where(lt(schema.eventos.creadoEn, sql`now() - make_interval(days => ${DIAS_EVENTOS})`))
    .returning({ id: schema.eventos.id });
  return Response.json({ borrados: borrados.length });
}
