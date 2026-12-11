import { usuarioActual } from "@/lib/auth/dal";
import { TORTUGA_HTML } from "@/game/tortuga/html";
import { leerTortuga } from "@/game/tortuga/sync";
import { CAPTURA } from "@/observabilidad/captura";
import { and, asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { NIVELES, nivelPorId } from "@/game/levels";
import { obtenerProgreso } from "@/game/progression";
import { RECETA_DIBUJOS, RECETA_SONIDOS } from "@/game/pedidometro";
import { PORTAL_AI } from "@/game/tortuga/portal-ai";
import { cupoRestante } from "@/ai/limites";

/** Para meter datos dentro de un <script> sin que un "</script>" los corte. */
const json = (v: unknown) => JSON.stringify(v).replace(/</g, "\\u003c");

/**
 * Sirve la Terminal Tortuga con el progreso del chico ya cargado.
 * Se muestra dentro de /jugar (iframe), pero también se puede abrir sola.
 */
export async function GET(req: Request) {
  const usuario = await usuarioActual();
  if (!usuario) return Response.redirect(new URL("/entrar", req.url), 307);
  const estado = await leerTortuga(usuario.id);

  // Lo que necesita PORTAL dentro de la terminal, armado desde la definición del nivel.
  const progreso = await obtenerProgreso(usuario.id);
  const nivel = nivelPorId(progreso.nivel);
  const contadores = ((progreso.estado as { contadores?: Record<string, number> }).contadores ?? {});
  const misAssets = await db()
    .select({ id: schema.assets.id, url: schema.assets.url, pedido: schema.assets.prompt, tipo: schema.assets.tipo })
    .from(schema.assets)
    .where(and(eq(schema.assets.usuarioId, usuario.id), eq(schema.assets.estado, "listo")))
    .orderBy(asc(schema.assets.creadoEn));
  const deTipo = (t: string) => misAssets.filter((a) => a.tipo === t).map(({ id, url, pedido }) => ({ id, url, pedido }));
  const chispas = await cupoRestante(usuario.id, "mensajes");
  const app = {
    nivel: nivel.id,
    niveles: NIVELES.length,
    rol: usuario.rol,
    desbloqueos: progreso.desbloqueos,
    pedidometro: nivel.ai?.pedidometro ?? null,
    recetaDibujos: RECETA_DIBUJOS,
    recetaSonidos: RECETA_SONIDOS,
    intro: nivel.intro && !contadores[`intro:${nivel.id}`] ? nivel.intro : null,
    chispas: chispas.quedan,
    chispasMax: chispas.limite,
    misSprites: deTipo("sprite"),
    misSonidos: deTipo("sonido"),
    misMusicas: deTipo("musica"),
    vars: { nombre: usuario.nombreVisible },
  };

  const datos = `<script>
window.__ESTADO__ = ${json(estado)};
window.__ROL__ = ${json(usuario.rol)};
window.__APP__ = ${json(app)};
(function () {
  var t = null, pendiente = null;
  function enviar() {
    if (!pendiente) return;
    var cuerpo = JSON.stringify(pendiente); pendiente = null;
    fetch("/api/tortuga", { method: "POST", body: cuerpo, keepalive: true, credentials: "same-origin" });
  }
  window.__guardarServidor = function (e) { pendiente = e; clearTimeout(t); t = setTimeout(enviar, 800); };
  addEventListener("pagehide", enviar);
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") enviar(); });
})();
${CAPTURA}
${PORTAL_AI}
</script>`;

  return new Response(TORTUGA_HTML.replace("<!--PORTAL_DATOS-->", datos), {
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });
}
