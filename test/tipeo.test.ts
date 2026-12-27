import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

// Extrae el bloque puro de la terminal y lo evalúa con un contexto de prueba.
const html = readFileSync("src/game/tortuga/terminal.html", "utf8");
const ini = html.indexOf("// ==TIPEO-INICIO==");
const fin = html.indexOf("// ==TIPEO-FIN==");
assert.ok(ini > 0 && fin > ini, "no encuentro el bloque TIPEO en terminal.html");

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ctx: any = vm.createContext({ norm: (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase() });
vm.runInContext(html.slice(ini, fin), ctx);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const CMDS: Record<string, any> = {
  avanzar: { arg: "num", ej: "avanzar 100" },
  derecha: { arg: "num", ej: "derecha 90" },
  izquierda: { arg: "num", ej: "izquierda 90" },
  color: { arg: "color", ej: "color amarillo" },
  limpiar: { arg: "ninguno", ej: "limpiar" },
  ayuda: { arg: "palabra", ej: "ayuda" },
  repetir: { arg: "esp", ej: "repetir 4 [ avanzar 80 derecha 90 ]" },
};
const ALIAS = { av: "avanzar", de: "derecha", iz: "izquierda" };
const entender = (w: string, sig: string | null = null, descubiertos = ["avanzar", "derecha", "izquierda", "color", "limpiar", "ayuda"]) =>
  ctx.entender(w, sig, w, { CMDS, ALIAS, descubiertos: new Set(descubiertos), vars: new Map(), procs: new Map(), extra: ["preguntar"] });

test("corrige errores de tipeo y letras cambiadas", () => {
  assert.equal(entender("avnazar").ej, "avanzar 100");
  assert.equal(entender("avansar", "100").ej, "avanzar 100");
  assert.equal(entender("derech", "45").ej, "derecha 45");
  assert.equal(entender("avanz").ej, "avanzar 100");
});

test("separa la palabra pegada al número", () => {
  assert.equal(entender("avanzar100").ej, "avanzar 100");
  assert.equal(entender("derecha90").ej, "derecha 90");
  assert.equal(entender("avnazar50").ej, "avanzar 50");
});

test("sinónimos e inglés apuntan a la palabra real", () => {
  const r = entender("forward", "50");
  assert.equal(r.tipo, "sinonimo");
  assert.equal(r.ej, "avanzar 50");
  assert.equal(entender("clear").ej, "limpiar");
});

test("sinónimo hacia un comando no descubierto cae al caso genérico", () => {
  const r = entender("repeat", null, ["avanzar", "derecha"]);
  assert.equal(r.tipo, "nada");
  assert.match(r.msg, /avanzar, derecha/);
});

test("sin parecido: orienta con lo que ya descubrió", () => {
  const r = entender("xyzxyz");
  assert.equal(r.tipo, "nada");
  assert.equal(r.ej, "avanzar 100");
  assert.doesNotMatch(r.msg, /quisiste/);
});

test("palabras de PORTAL también se corrigen", () => {
  assert.equal(entender("pregunar").ej, "preguntar");
});

test("parecida: colores y límites por largo", () => {
  const colores = ["amarillo", "azul", "rojo"];
  assert.equal(ctx.parecida("amarilo", colores), "amarillo");
  assert.equal(ctx.parecida("rjo", colores), "rojo");
  assert.equal(ctx.parecida("xy", colores), null);
  assert.equal(ctx.parecida("aa", ["rojo"]), null);
});
