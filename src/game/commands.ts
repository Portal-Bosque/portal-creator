/**
 * Motor de comandos fijos. Corre en el navegador (sin AI y sin red), igual que la
 * Terminal Tortuga actual. Cada comando pide una llave: si el chico no la tiene, el
 * comando "no existe" todavía, y así se va descubriendo de a poco.
 *
 * TODO (tarea T3): portar acá la tortuga, repetir, cajas, si, aprender y VIBORITA desde
 * terminal-tortuga/index.html. Hoy solo están los comandos de sistema y los que
 * conectan con la AI, para mostrar la forma.
 */
import type { EventoJuego } from "./eventos";
import { NIVELES, nivelPorId, rango, type Llave } from "./levels";

export type Contexto = {
  nombre: string;
  nivel: string;
  puntos: number;
  desbloqueos: string[];
};

export type Accion =
  | { tipo: "limpiar" }
  | { tipo: "ai"; pedido: string } // va a /api/chat
  | { tipo: "crear"; que: "sprite" | "sonido" | "musica"; pedido: string }; // la AI genera un asset

export type Resultado = {
  salida: string[];
  evento?: EventoJuego;
  accion?: Accion;
};

type Comando = {
  nombre: string;
  llave: Llave;
  ayuda: string;
  ejecutar: (args: string[], ctx: Contexto) => Resultado;
};

const COMANDOS: Comando[] = [
  {
    nombre: "ayuda",
    llave: "cmd:ayuda",
    ayuda: "muestra los comandos que conocés",
    ejecutar: (_a, ctx) => ({
      salida: [
        "Comandos que conocés:",
        ...COMANDOS.filter((c) => ctx.desbloqueos.includes(c.llave)).map((c) => `  ${c.nombre.padEnd(12)} ${c.ayuda}`),
      ],
    }),
  },
  {
    nombre: "pista",
    llave: "cmd:pista",
    ayuda: "qué tenés que hacer para pasar de nivel",
    ejecutar: (_a, ctx) => {
      const n = nivelPorId(ctx.nivel);
      const i = NIVELES.findIndex((x) => x.id === n.id);
      return {
        salida: [`Nivel ${i}: ${n.titulo}`, n.objetivo, `Rango: ${rango(ctx.puntos)} (${ctx.puntos} puntos)`],
      };
    },
  },
  {
    nombre: "limpiar",
    llave: "cmd:limpiar",
    ayuda: "borra la pantalla",
    ejecutar: () => ({ salida: [], accion: { tipo: "limpiar" } }),
  },
  {
    nombre: "preguntar",
    llave: "cmd:preguntar",
    ayuda: "le pedís algo a la AI: preguntar quiero que la viborita vaya más rápido",
    ejecutar: (args) =>
      args.length === 0
        ? { salida: ["¿Qué le querés preguntar? Ejemplo: preguntar cómo hago que la manzana sea roja"] }
        : { salida: [], accion: { tipo: "ai", pedido: args.join(" ") } },
  },
  {
    nombre: "crear",
    llave: "cmd:crear",
    ayuda: "la AI crea un dibujo o sonido: crear sprite una viborita verde con anteojos",
    ejecutar: (args, ctx) => {
      const [que, ...resto] = args;
      if (que !== "sprite" && que !== "sonido" && que !== "musica") {
        return { salida: ["Probá: crear sprite ..., crear sonido ... o crear musica ..."] };
      }
      if (!ctx.desbloqueos.includes(`herramienta:${que}`)) {
        return { salida: [`Todavía no podés crear ${que}. Seguí avanzando.`] };
      }
      if (resto.length === 0) return { salida: [`Describí cómo querés que sea. Ejemplo: crear ${que} ...`] };
      return { salida: [], accion: { tipo: "crear", que, pedido: resto.join(" ") } };
    },
  },
];

export function ejecutar(linea: string, ctx: Contexto): Resultado {
  const partes = linea.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return { salida: [] };
  const [nombre, ...args] = partes;
  const cmd = COMANDOS.find((c) => c.nombre === nombre.toLowerCase());
  if (!cmd || !ctx.desbloqueos.includes(cmd.llave)) {
    return {
      salida: [`No conozco "${nombre}". Escribí ayuda para ver lo que sé hacer.`],
      evento: { tipo: "comando", comando: nombre.slice(0, 40), ok: false },
    };
  }
  const r = cmd.ejecutar(args, ctx);
  return { ...r, evento: r.evento ?? { tipo: "comando", comando: cmd.nombre, ok: true } };
}
