/**
 * Chequeos de los niveles y recorridos. Corren con `npm run niveles` y en los tests, así un
 * error al editar un nivel aparece antes de llegar a los chicos.
 */
import type { RecorridoArmado } from "../recorridos/index.ts";
import type { Guion } from "../guion/tipos.ts";
import { MEDIDAS, type HerramientaAI, type Nivel } from "./tipos.ts";
import { COMANDOS, PREMIOS_TORTUGA } from "../tortuga/comandos.ts";
import type { Desafio } from "../desafios/tipos.ts";

const LLAVE_DE_HERRAMIENTA: Partial<Record<HerramientaAI, string>> = {
  crearSprite: "herramienta:sprite",
  crearSonido: "herramienta:sonido",
  crearMusica: "herramienta:musica",
};

export function validarCatalogo(catalogo: Nivel[], desafios: Desafio[] = []): string[] {
  const errores: string[] = [];
  const ids = new Set<string>();
  const idsDesafio = new Set(desafios.map((d) => d.id));
  for (const n of catalogo) {
    const donde = `Nivel ${n.id}`;
    if (ids.has(n.id)) errores.push(`${donde}: el id está repetido`);
    ids.add(n.id);
    if (!/^[a-z0-9-]+$/.test(n.id)) errores.push(`${donde}: el id solo puede tener minúsculas, números y guiones`);
    if (!n.titulo.trim() || !n.objetivo.trim() || !n.paraQue.trim()) errores.push(`${donde}: falta título, objetivo o paraQue`);
    errores.push(...validarLlaves(n.desbloquea).map((e) => `${donde}: ${e}`));
    for (const d of n.desafios ?? []) if (!idsDesafio.has(d)) errores.push(`${donde}: abre el desafío "${d}", que no existe`);
    for (const c of n.paraPasar) {
      if (c.tipo === "medida" && !(c.medida in MEDIDAS)) errores.push(`${donde}: la medida "${c.medida}" no existe (ver MEDIDAS)`);
      if (c.tipo === "desafio" && !idsDesafio.has(c.id)) errores.push(`${donde}: pide el desafío "${c.id}", que no existe`);
      if (c.tipo === "desafio" && (c.estrellas < 1 || c.estrellas > 3)) errores.push(`${donde}: un desafío se pasa con 1 a 3 estrellas`);
      if (c.tipo !== "desafio" && c.minimo < 1) errores.push(`${donde}: el mínimo tiene que ser 1 o más`);
    }
    if (n.ai && n.ai.herramientas.length === 0) errores.push(`${donde}: tiene ai pero ninguna herramienta`);
    if (n.ai?.pedidometro?.some((p) => p.pistas.length === 0)) errores.push(`${donde}: una parte del pedidómetro no tiene pistas`);
    if (n.intro) errores.push(...validarGuion(n.intro).map((e) => `${donde}, intro: ${e}`));
  }
  return errores;
}

/** Que cada llave cmd:/premio: exista en el engine. */
export function validarLlaves(llaves: readonly string[]): string[] {
  const errores: string[] = [];
  for (const l of llaves) {
    const [tipo, valor = ""] = l.split(":");
    if (tipo === "cmd" && !COMANDOS.has(valor)) errores.push(`abre "${l}", pero ese comando no existe en el engine (src/game/tortuga/comandos.ts)`);
    if (tipo === "premio") {
      const [t, v] = valor.split("-");
      const lista = (PREMIOS_TORTUGA as Record<string, readonly string[]>)[t];
      if (!lista || !lista.includes(v)) errores.push(`abre "${l}", pero ese premio no existe en el engine`);
    }
  }
  return errores;
}

/** Que cada desafío tenga id único, nombre y un programa. */
export function validarDesafios(desafios: Desafio[]): string[] {
  const errores: string[] = [];
  const ids = new Set<string>();
  for (const d of desafios) {
    const donde = `Desafío ${d.id}`;
    if (ids.has(d.id)) errores.push(`${donde}: el id está repetido`);
    ids.add(d.id);
    if (!/^[a-z0-9-]+$/.test(d.id)) errores.push(`${donde}: el id solo puede tener minúsculas, números y guiones`);
    if (!d.nombre.trim() || !d.programa.trim()) errores.push(`${donde}: falta nombre o programa`);
    if (!(d.mejor >= 1)) errores.push(`${donde}: "mejor" tiene que ser 1 o más`);
  }
  return errores;
}

export function validarGuion(g: Guion): string[] {
  const errores: string[] = [];
  g.forEach((p, i) => {
    const paso = `paso ${i + 1}`;
    if (p.tipo === "esperar" && !p.sugerencia.trim()) errores.push(`${paso}: "esperar" necesita una sugerencia`);
    if (p.tipo === "elegir" && (p.opciones.length < 2 || p.opciones.length > 4)) errores.push(`${paso}: "elegir" lleva de 2 a 4 opciones`);
    if ((p.tipo === "portal" || p.tipo === "terminal") && !p.texto.trim()) errores.push(`${paso}: texto vacío`);
  });
  return errores;
}

/** Revisa que el recorrido tenga sentido en orden: la AI aparece después de desbloquearla, etc. */
export function validarRecorrido(r: RecorridoArmado): string[] {
  const errores: string[] = [];
  const llaves = new Set<string>(r.llavesIniciales ?? []);
  errores.push(...validarLlaves(r.llavesIniciales ?? []).map((e) => `Recorrido ${r.id}, llavesIniciales: ${e}`));
  const vistos = new Set<string>();
  if (r.lista.length === 0) errores.push(`Recorrido ${r.id}: no tiene niveles`);
  r.lista.forEach((n, i) => {
    const donde = `Recorrido ${r.id}, nivel ${n.id}`;
    if (vistos.has(n.id)) errores.push(`${donde}: aparece dos veces`);
    vistos.add(n.id);
    n.desbloquea.forEach((l) => llaves.add(l));
    const ultimo = i === r.lista.length - 1;
    if (ultimo && n.paraPasar.length > 0) errores.push(`${donde}: es el último, no debería tener condiciones para pasar`);
    if (!ultimo && n.paraPasar.length === 0) errores.push(`${donde}: no tiene condiciones para pasar y no es el último`);
    if (n.ai) {
      if (!llaves.has("modo:ai")) errores.push(`${donde}: usa AI pero "modo:ai" no se desbloqueó todavía`);
      for (const h of n.ai.herramientas) {
        const falta = LLAVE_DE_HERRAMIENTA[h];
        if (falta && !llaves.has(falta)) errores.push(`${donde}: usa ${h} pero "${falta}" no se desbloqueó todavía`);
      }
    }
  });
  return errores;
}
