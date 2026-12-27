import { test } from "node:test";
import assert from "node:assert/strict";
import { CATALOGO } from "../src/game/niveles/index.ts";
import { validarCatalogo, validarDesafios, validarRecorrido } from "../src/game/niveles/validar.ts";
import { DESAFIOS } from "../src/game/desafios/index.ts";
import { COMANDOS_TORTUGA } from "../src/game/tortuga/comandos.ts";
import { datosTortuga } from "../src/game/tortuga/datos.ts";
import { readFileSync } from "node:fs";
import { RECORRIDOS, armarRecorrido, llavesEn } from "../src/game/recorridos/index.ts";
import { MotorGuion } from "../src/game/guion/motor.ts";
import { RECETA_DIBUJOS, RECETA_REGLAS, medirPedido } from "../src/game/pedidometro.ts";

test("el catálogo de niveles no tiene errores", () => {
  assert.deepEqual(validarCatalogo(CATALOGO, DESAFIOS), []);
});

test("los desafíos no tienen errores", () => {
  assert.deepEqual(validarDesafios(DESAFIOS), []);
});

test("el validador avisa comandos, medidas y desafíos que no existen", () => {
  const malo = {
    ...CATALOGO[0],
    desbloquea: ["cmd:volar" as const],
    desafios: ["no-existe"],
    paraPasar: [{ tipo: "medida" as const, medida: "saltos" as never, minimo: 1 }],
  };
  const e = validarCatalogo([malo], DESAFIOS).join("\n");
  assert.match(e, /cmd:volar/);
  assert.match(e, /no-existe/);
  assert.match(e, /saltos/);
});

const terminal = readFileSync(new URL("../src/game/tortuga/terminal.html", import.meta.url), "utf8");

test("la lista de comandos del engine coincide con la terminal", () => {
  const bloque = terminal.slice(terminal.indexOf("const CMDS = {"), terminal.indexOf("const ALIAS"));
  const enHtml = [...bloque.matchAll(/^\s+([a-z_]+):\s*\{/gm)].map((m) => m[1]);
  assert.deepEqual([...enHtml].sort(), [...COMANDOS_TORTUGA].sort());
});

test("la terminal no tiene niveles escritos adentro (salvo la copia que genera npm run tortuga)", () => {
  const sinDatos = terminal.replace(/\/\*DATOS\*\/[\s\S]*?\/\*FIN DATOS\*\//, "");
  assert.doesNotMatch(sinDatos, /\{ g: \d/, "CMDS no lleva número de nivel");
  const copia = JSON.parse(terminal.match(/\/\*DATOS\*\/([\s\S]*?)\/\*FIN DATOS\*\//)![1]);
  const comandos = CATALOGO.filter((n) => n.etapa === "comandos");
  const esperado = datosTortuga(comandos);
  esperado.niveles[esperado.niveles.length - 1].pasos = [];
  assert.deepEqual(copia, JSON.parse(JSON.stringify(esperado)), "corré npm run tortuga para actualizar la copia");
});

test("los datos para la terminal salen del nivel", () => {
  const d = datosTortuga(CATALOGO.filter((n) => n.etapa === "comandos"));
  assert.deepEqual(d.niveles[1].premios, [["forma", "nave"]]);
  assert.ok(d.niveles[1].desafios.includes("cuadrado"));
  assert.deepEqual(d.niveles[0].pasos[0], { texto: "Hacé 25 movimientos o giros", medida: "movs", meta: 25 });
  assert.equal(d.niveles[5].pasos[0].contador, "reglas_viborita");
});

for (const r of RECORRIDOS) {
  test(`el recorrido "${r.id}" no tiene errores`, () => {
    assert.deepEqual(validarRecorrido(armarRecorrido(r)), []);
  });
}

test("el validador avisa si la AI aparece antes de desbloquearla", () => {
  const r = armarRecorrido({ id: "x", titulo: "x", descripcion: "x", niveles: ["n7-detective", "n10-mi-juego"] });
  assert.ok(validarRecorrido(r).some((e) => e.includes('"modo:ai" no se desbloqueó')));
});

test("un recorrido con un nivel que no existe falla al armarse", () => {
  assert.throws(() => armarRecorrido({ id: "x", titulo: "x", descripcion: "x", niveles: ["no-existe"] }), /no está en el catálogo/);
});

test("los ajustes del recorrido pisan al nivel sin tocar el catálogo", () => {
  const r = armarRecorrido(RECORRIDOS.find((x) => x.id === "ai-directo")!);
  const minimo = (n: { paraPasar: { tipo: string; minimo?: number }[] }) => n.paraPasar[0].minimo;
  assert.equal(minimo(r.lista[0]), 1);
  assert.equal(minimo(CATALOGO.find((n) => n.id === "n5-viborita")!), 3, "el catálogo queda igual");
  assert.ok(llavesEn(r, "n5-viborita").includes("cmd:si"), "incluye las llaves iniciales");
});

test("el motor de guion recorre la intro de PORTAL", () => {
  const intro = CATALOGO.find((n) => n.id === "n6-preguntar")!.intro!;
  const g = new MotorGuion(intro, { nombre: "Sofi" });
  let r = g.avanzar();
  assert.deepEqual(r.espera, { tipo: "texto", sugerencia: "abrir portal", prompt: "terminal", libre: false });
  r = g.avanzar("cualquier cosa");
  assert.deepEqual(r.salida[0], { tipo: "eco", prompt: "terminal", texto: "abrir portal" });
  assert.equal(r.espera?.tipo === "texto" && r.espera.sugerencia, "Sofi", "la sugerencia usa el nombre");
  r = g.avanzar("Juli");
  assert.ok(r.salida.some((s) => s.tipo === "portal" && s.texto.includes("¡Hola, Juli!")));
  assert.equal(r.espera?.tipo, "eleccion");
  r = g.avanzar(2);
  assert.ok(r.salida[0].tipo === "portal" && r.salida[0].texto.startsWith("No."));
  assert.equal(r.terminado, true);
  assert.ok(r.salida.some((s) => s.tipo === "contar" && s.contador === "intro_portal"));
});

test("el pedidómetro distingue un pedido vago de uno bueno", () => {
  const vago = medirPedido("preguntar hacelo mejor", RECETA_REGLAS);
  assert.equal(vago.faltan.length, 3);
  const bueno = medirPedido("preguntar que vaya un poco más rápido cada vez que come una manzana", RECETA_REGLAS);
  assert.deepEqual(bueno.faltan, []);
  const sinCuanto = medirPedido("que sea más rápida cuando come", RECETA_REGLAS);
  assert.deepEqual(sinCuanto.faltan.map((p) => p.id), ["cuanto"]);
});

test("pedidómetro de dibujos reconoce pedidos reales de chicos", () => {
  const faltan = (t: string) => medirPedido(t, RECETA_DIBUJOS).faltan.length;
  assert.equal(faltan("un cowboy arriba de su caballo blanco estilo anime"), 0);
  assert.equal(faltan("una nave triangular estilo anime"), 0);
  assert.ok(faltan("un dibujo") >= 2);
});
