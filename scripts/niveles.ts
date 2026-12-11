/**
 * npm run niveles: muestra cada recorrido con sus niveles y revisa que no haya errores.
 * Sirve para revisar en equipo un cambio de niveles antes de subirlo.
 */
import { CATALOGO } from "../src/game/niveles/index.ts";
import { validarCatalogo, validarDesafios, validarRecorrido } from "../src/game/niveles/validar.ts";
import { DESAFIOS } from "../src/game/desafios/index.ts";
import { RECORRIDOS, armarRecorrido } from "../src/game/recorridos/index.ts";

const errores = [...validarCatalogo(CATALOGO, DESAFIOS), ...validarDesafios(DESAFIOS)];

for (const r of RECORRIDOS.map((x) => armarRecorrido(x))) {
  console.log(`\n■ ${r.titulo}  [${r.id}]\n  ${r.descripcion}`);
  r.lista.forEach((n, i) => {
    const ai = n.ai ? `  · PORTAL: ${n.ai.modo} (${n.ai.herramientas.join(", ")})` : "";
    const intro = n.intro ? `  · intro de ${n.intro.length} pasos` : "";
    const desafios = n.desafios?.length ? `  · desafíos: ${n.desafios.join(", ")}` : "";
    console.log(`  ${String(i).padStart(2)}. ${n.titulo.padEnd(24)} ${n.id}${ai}${intro}${desafios}`);
  });
  errores.push(...validarRecorrido(r));
}

console.log(`\n■ Desafíos de figuras\n` + DESAFIOS.map((d, i) => `  ${String(i + 1).padStart(2)}. ${d.nombre.padEnd(24)} ${d.id}  (★★★ con ${d.mejor})`).join("\n"));

if (errores.length) {
  console.error(`\n✗ ${errores.length} error(es):\n` + errores.map((e) => `  - ${e}`).join("\n"));
  process.exit(1);
}
console.log("\n✓ Niveles y recorridos sin errores");
