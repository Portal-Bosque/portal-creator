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
import { datosTortuga } from "@/game/tortuga/datos";
import { ANOTADOR } from "@/game/tortuga/anotador";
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
  // El login deja una marca de 10 minutos para que la terminal repita la demo de bienvenida; se consume acá.
  const demoLogin = req.headers.get("cookie")?.includes("portal_demo=1") ?? false;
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
  // El engine no tiene niveles adentro: le pasamos los del recorrido, armados desde los datos.
  const idx = NIVELES.findIndex((n) => n.id === progreso.nivel);
  const nivelesTortuga = idx >= 0 ? NIVELES : [nivel];
  const datosNiveles = datosTortuga(nivelesTortuga, {
    comandosExtra: progreso.desbloqueos.filter((l) => l.startsWith("cmd:")).map((l) => l.slice(4)),
    contadores,
  });
  const estadoTortuga = { ...(estado ?? { d: [], stats: {}, extra: {} }), nivel: Math.max(0, idx) };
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
    demo: demoLogin,
    vars: { nombre: usuario.nombreVisible },
  };

  const datos = `<script>
window.__ESTADO__ = ${json(estadoTortuga)};
window.__TORTUGA_DATOS__ = ${json(datosNiveles)};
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
  // La tortuga festejó un nivel: guardamos ya y el servidor confirma. Si el nivel nuevo trae algo
  // que solo se agarra recargando (intro, PORTAL...), recargamos.
  window.__alSubir = function () {
    clearTimeout(t);
    var cuerpo = JSON.stringify(pendiente); pendiente = null;
    if (!cuerpo || cuerpo === "null") return;
    fetch("/api/tortuga", { method: "POST", body: cuerpo, credentials: "same-origin" })
      .then(function (r) { return r.json(); })
      .then(function (r) { if (r && r.recargar) setTimeout(function () { location.reload(); }, 2500); })
      .catch(function () {});
  };
  // Desafío de figura cumplido: el servidor guarda las estrellas (los niveles pueden pedir un desafío).
  window.__desafio = function (id, estrellas, comandos) {
    fetch("/api/progreso", { method: "POST", credentials: "same-origin", body: JSON.stringify({ tipo: "desafio", id: id, estrellas: estrellas, comandos: comandos }) })
      .then(function (r) { return r.json(); })
      .then(function (r) { if (r && r.subio) setTimeout(function () { location.reload(); }, 2500); })
      .catch(function () {});
  };
  addEventListener("pagehide", enviar);
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") enviar(); });
})();
${CAPTURA}
${PORTAL_AI}
${ANOTADOR}
</script>`;

  return new Response(TORTUGA_HTML.replace("<!--PORTAL_DATOS-->", datos), {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      ...(demoLogin ? { "set-cookie": "portal_demo=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax" } : {}),
    },
  });
}
