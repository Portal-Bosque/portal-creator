/**
 * Chequeos de los niveles y recorridos. Corren con `npm run niveles` y en los tests, así un
 * error al editar un nivel aparece antes de llegar a los chicos.
 */
import type { RecorridoArmado } from "../recorridos/index.ts";
import type { Guion } from "../guion/tipos.ts";
import type { HerramientaAI, Nivel } from "./tipos.ts";

const LLAVE_DE_HERRAMIENTA: Partial<Record<HerramientaAI, string>> = {
  crearSprite: "herramienta:sprite",
  crearSonido: "herramienta:sonido",
  crearMusica: "herramienta:musica",
};

export function validarCatalogo(catalogo: Nivel[]): string[] {
  const errores: string[] = [];
  const ids = new Set<string>();
  const tortuga = new Set<number>();
  for (const n of catalogo) {
    const donde = `Nivel ${n.id}`;
    if (ids.has(n.id)) errores.push(`${donde}: el id está repetido`);
    ids.add(n.id);
    if (!/^[a-z0-9-]+$/.test(n.id)) errores.push(`${donde}: el id solo puede tener minúsculas, números y guiones`);
    if (!n.titulo.trim() || !n.objetivo.trim() || !n.paraQue.trim()) errores.push(`${donde}: falta título, objetivo o paraQue`);
    if (n.nivelTortuga !== undefined) {
      if (tortuga.has(n.nivelTortuga)) errores.push(`${donde}: nivelTortuga ${n.nivelTortuga} ya lo usa otro nivel`);
      tortuga.add(n.nivelTortuga);
    }
    if (n.ai && n.ai.herramientas.length === 0) errores.push(`${donde}: tiene ai pero ninguna herramienta`);
    if (n.ai?.pedidometro?.some((p) => p.pistas.length === 0)) errores.push(`${donde}: una parte del pedidómetro no tiene pistas`);
    if (n.intro) errores.push(...validarGuion(n.intro).map((e) => `${donde}, intro: ${e}`));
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
