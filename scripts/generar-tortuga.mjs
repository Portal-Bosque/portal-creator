// Genera src/game/tortuga/html.ts a partir de src/game/tortuga/terminal.html.
// La terminal original sigue siendo la fuente: se edita ahí y se corre `npm run tortuga`.
// Cambios que se le aplican para la app:
//  - el progreso se carga de window.__ESTADO__ (lo inyecta el servidor) en vez de localStorage,
//  - guardar() manda el estado al servidor (y no deja nada en localStorage, por si la compu es compartida),
//  - `desbloquear` y `reiniciar` solo existen para docentes.
import { readFileSync, writeFileSync } from "node:fs";

let html = readFileSync("src/game/tortuga/terminal.html", "utf8");

function reemplazar(viejo, nuevo) {
  if (!html.includes(viejo)) throw new Error(`No encontré en la terminal: ${viejo.slice(0, 80)}`);
  html = html.replace(viejo, nuevo);
}

reemplazar(
  "try { localStorage.setItem('tortuga-v3', JSON.stringify({ nivel, d: [...descubiertos], stats, extra })); } catch (e) {}",
  "window.__guardarServidor && window.__guardarServidor({ nivel, d: [...descubiertos], stats, extra });",
);
reemplazar(
  "const s = JSON.parse(localStorage.getItem('tortuga-v3') || 'null');",
  "const s = window.__ESTADO__ || null;",
);
reemplazar(
  "const SOLO_DOCENTE = new Set(['desbloquear', 'reiniciar']);",
  "const SOLO_DOCENTE = new Set(window.__ROL__ === 'docente' ? ['desbloquear', 'reiniciar'] : []);",
);
reemplazar("<script>", "<!--PORTAL_DATOS-->\n<script>");

writeFileSync(
  "src/game/tortuga/html.ts",
  "// ARCHIVO GENERADO por scripts/generar-tortuga.mjs desde src/game/tortuga/terminal.html. No editar a mano.\n" +
    `export const TORTUGA_HTML = ${JSON.stringify(html)};\n`,
);
console.log("tortuga: src/game/tortuga/html.ts generado.");
