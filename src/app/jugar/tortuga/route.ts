import { usuarioActual } from "@/lib/auth/dal";
import { TORTUGA_HTML } from "@/game/tortuga/html";
import { leerTortuga } from "@/game/tortuga/sync";
import { CAPTURA } from "@/observabilidad/captura";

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

  const datos = `<script>
window.__ESTADO__ = ${json(estado)};
window.__ROL__ = ${json(usuario.rol)};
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
</script>`;

  return new Response(TORTUGA_HTML.replace("<!--PORTAL_DATOS-->", datos), {
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });
}
