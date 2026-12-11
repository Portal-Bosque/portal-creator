import "server-only";
import { put } from "@vercel/blob";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { consumirCupo } from "@/ai/limites";
import { proveedorPara } from "./proveedores";
import type { TipoAsset } from "./tipos";

/**
 * Crea un asset: chequea el cupo del día, elige proveedor, guarda la fila, genera y sube a Vercel Blob.
 * Lo usan las herramientas de la AI (src/ai/herramientas.ts) y /api/assets.
 */
export async function crearAsset(opts: {
  usuarioId: string;
  tipo: TipoAsset;
  prompt: string;
  nombre?: string;
  versionDe?: string;
}) {
  const proveedor = proveedorPara(opts.tipo);
  if (!proveedor) return { ok: false as const, mensaje: `No hay servicio configurado para ${opts.tipo}` };
  if (!(await consumirCupo(opts.usuarioId, "assets"))) {
    return { ok: false as const, mensaje: "Llegaste al límite de creaciones de hoy. ¡Mañana hay más!" };
  }

  const [fila] = await db()
    .insert(schema.assets)
    .values({
      usuarioId: opts.usuarioId,
      tipo: opts.tipo,
      proveedor: proveedor.id,
      prompt: opts.prompt,
      nombre: opts.nombre,
      versionDe: opts.versionDe,
    })
    .returning();

  const r = await proveedor.generar({ tipo: opts.tipo, prompt: opts.prompt });
  if (r.estado === "error") {
    await db().update(schema.assets).set({ estado: "error" }).where(eq(schema.assets.id, fila.id));
    return { ok: false as const, mensaje: r.mensaje };
  }
  if (r.estado === "pendiente") {
    await db().update(schema.assets).set({ trabajoExterno: r.trabajoExterno }).where(eq(schema.assets.id, fila.id));
    return { ok: true as const, id: fila.id, estado: "pendiente" as const };
  }

  const blob = await put(`assets/${opts.usuarioId}/${fila.id}.${r.extension}`, r.datos, {
    access: "public",
    contentType: r.contentType,
  });
  await db().update(schema.assets).set({ estado: "listo", url: blob.url }).where(eq(schema.assets.id, fila.id));
  return { ok: true as const, id: fila.id, estado: "listo" as const, url: blob.url };
}
