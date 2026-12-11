import { test } from "node:test";
import assert from "node:assert/strict";
import { CATALOGO } from "../src/game/niveles/index.ts";
import { validarCatalogo, validarRecorrido } from "../src/game/niveles/validar.ts";
import { RECORRIDOS, armarRecorrido, llavesEn } from "../src/game/recorridos/index.ts";
import { MotorGuion } from "../src/game/guion/motor.ts";
import { RECETA_REGLAS, medirPedido } from "../src/game/pedidometro.ts";

test("el catálogo de niveles no tiene errores", () => {
  assert.deepEqual(validarCatalogo(CATALOGO), []);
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
