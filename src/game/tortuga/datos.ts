/**
 * Lo que el engine (la Terminal Tortuga) necesita saber de los niveles, armado desde los datos:
 * el catálogo de niveles, el recorrido y los desafíos. El engine no tiene niveles adentro:
 * en la app se los pasa el servidor (window.__TORTUGA_DATOS__) y en el HTML suelto usa una copia
 * que escribe `npm run tortuga`.
 */
import { DESAFIOS } from "../desafios/index.ts";
import type { Desafio } from "../desafios/tipos.ts";
import { MEDIDAS, type Condicion, type Nivel } from "../niveles/tipos.ts";

/** Un paso de `pista`. El engine mide `medida` solo; `contador` y `desafio` los cuenta como le dicen. */
export type PasoTortuga = { texto: string; meta: number; medida?: string; contador?: string; desafio?: string };

export type NivelTortuga = {
  id: string;
  titulo: string;
  objetivo: string;
  /** Comandos que se abren al llegar a este nivel (de las llaves cmd:). */
  comandos: string[];
  /** Premios que se ganan al llegar: ["forma", "nave"]. */
  premios: [string, string][];
  /** Desafíos de figuras que se abren en este nivel (ids). */
  desafios: string[];
  /** Lo que hay que hacer para pasar. Vacío = último nivel. */
  pasos: PasoTortuga[];
};

export type DatosTortuga = {
  niveles: NivelTortuga[];
  desafios: Pick<Desafio, "id" | "nombre" | "programa" | "mejor">[];
  /** Comandos que el chico ya tiene aunque su nivel no los abra (llaves iniciales del recorrido, docente...). */
  comandosExtra?: string[];
  /** Cómo van los contadores del servidor, para mostrarlos en `pista`. */
  contadores?: Record<string, number>;
};

function textoPorDefecto(c: Condicion, desafios: Desafio[]) {
  if (c.texto) return c.texto;
  if (c.tipo === "medida") return `${MEDIDAS[c.medida]}: ${c.minimo}`;
  if (c.tipo === "contador") return `${c.nombre.replace(/_/g, " ")}: ${c.minimo}`;
  const d = desafios.find((x) => x.id === c.id);
  return `Desafío ${d?.nombre ?? c.id} con ${"★".repeat(c.estrellas)}`;
}

export function nivelParaTortuga(n: Nivel, desafios: Desafio[] = DESAFIOS): NivelTortuga {
  const de = (tipo: string) => n.desbloquea.filter((l) => l.startsWith(tipo + ":")).map((l) => l.slice(tipo.length + 1));
  return {
    id: n.id,
    titulo: n.titulo,
    objetivo: n.objetivo,
    comandos: de("cmd"),
    premios: de("premio").map((p) => p.split("-") as [string, string]),
    desafios: n.desafios ?? [],
    pasos: n.paraPasar.map((c) => ({
      texto: textoPorDefecto(c, desafios),
      ...(c.tipo === "medida" ? { medida: c.medida, meta: c.minimo } : c.tipo === "contador" ? { contador: c.nombre, meta: c.minimo } : { desafio: c.id, meta: c.estrellas }),
    })),
  };
}

export function datosTortuga(niveles: Nivel[], extra: Pick<DatosTortuga, "comandosExtra" | "contadores"> = {}): DatosTortuga {
  return {
    niveles: niveles.map((n) => nivelParaTortuga(n)),
    desafios: DESAFIOS.map(({ id, nombre, programa, mejor }) => ({ id, nombre, programa, mejor })),
    ...extra,
  };
}
