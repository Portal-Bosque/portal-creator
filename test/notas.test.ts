import { test } from "node:test";
import assert from "node:assert/strict";
import { exportarNotas, exportarNotasDeClase } from "../src/game/notas.ts";
import { ANOTADOR } from "../src/game/tortuga/anotador.ts";

const notas = [
  { texto: "repetir 4 [ avanzar 80 derecha 90 ]", nivel: "n1-repetir", creadaEn: new Date("2026-12-15T15:00:00Z") },
  { texto: "una caja guarda un número", nivel: "n2-cajas", creadaEn: new Date("2026-12-14T15:00:00Z") },
  { texto: "otra del mismo día", nivel: null, creadaEn: new Date("2026-12-14T18:00:00Z") },
];

test("exportar a Markdown agrupa por día y ordena de la más vieja a la más nueva", () => {
  const md = exportarNotas(notas, "Ana", "md");
  assert.match(md, /^# Mis notas, Ana/);
  assert.ok(md.indexOf("## 2026-12-14") < md.indexOf("## 2026-12-15"));
  assert.ok(md.indexOf("una caja guarda") < md.indexOf("otra del mismo día"));
  assert.equal(md.match(/## 2026-12-14/g)?.length, 1);
});

test("exportar a texto plano incluye fecha, nivel y texto", () => {
  const txt = exportarNotas(notas, "Ana", "txt");
  assert.match(txt, /\[2026-12-14 · n2-cajas\]\nuna caja guarda un número/);
});

test("sin notas, el archivo lo dice", () => {
  assert.match(exportarNotas([], "Ana", "md"), /Todavía no hay notas/);
});

test("el script del anotador es JavaScript válido", () => {
  assert.doesNotThrow(() => new Function(ANOTADOR));
});

test("exportar la clase junta a los chicos en orden alfabético, con sus notas", () => {
  const md = exportarNotasDeClase([{ nombre: "Zoe", notas }, { nombre: "Ana", notas: [] }], "Clase 1", "md");
  assert.match(md, /^# Notas de la clase Clase 1/);
  assert.ok(md.indexOf("# Mis notas, Ana") < md.indexOf("# Mis notas, Zoe"));
  assert.match(md, /una caja guarda un número/);
});
