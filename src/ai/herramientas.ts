import "server-only";
import { tool } from "ai";
import { z } from "zod";
import { crearAsset } from "@/assets/servicio";
import { proveedorPara } from "@/assets/proveedores";
import type { TipoAsset } from "@/assets/tipos";
import type { HerramientaAI, Nivel } from "@/game/niveles/tipos";

/**
 * Herramientas que la AI puede usar. Cuáles se ofrecen las decide el nivel (`ai.herramientas`
 * en src/game/niveles/catalogo/), y las que generan assets además piden la llave y un proveedor.
 */
export function herramientasPara(usuarioId: string, desbloqueos: string[], nivel: Nivel) {
  const proponerRegla = tool({
    description:
      "Propone UNA regla para el juego del chico, con la sintaxis: si <condición> [ <acciones> ]. " +
      "No la agrega al juego: se la muestra al chico para que la lea, prediga qué pasa y la escriba él.",
    inputSchema: z.object({
      regla: z.string().describe("La regla, ej: si come_manzana [ velocidad = velocidad + 1 ]"),
      explicacion: z.string().describe("Qué hace cada parte, en una oración simple"),
      opciones: z
        .array(z.string())
        .length(3)
        .optional()
        .describe("Solo si el nivel pide predicción con opciones: 3 predicciones cortas, una correcta y dos creíbles, mezcladas"),
      correcta: z.number().int().min(0).max(2).optional().describe("Índice de la opción correcta (el chico no lo ve)"),
    }),
    execute: async (r) => ({ mostrada: true, ...r }),
  });

  const repreguntar = tool({
    description:
      "Cuando el pedido del chico es vago, en vez de adivinar hacés UNA pregunta para que lo precise. " +
      "Podés mostrar hasta 3 interpretaciones posibles para que vea que hubieras tenido que adivinar.",
    inputSchema: z.object({
      pregunta: z.string().describe("Una sola pregunta corta"),
      interpretaciones: z.array(z.string()).max(3).optional().describe("Lo que podrías haber entendido, ej: más rápida, más manzanas, con paredes"),
    }),
    execute: async (r) => ({ mostrada: true, ...r }),
  });

  const creador = (tipo: TipoAsset, descripcion: string) =>
    tool({
      description: descripcion,
      inputSchema: z.object({
        pedido: z.string().describe("Descripción clara y concreta, armada junto con el chico"),
        nombre: z.string().describe("Nombre corto para usarlo en el juego, ej: viborita, manzana, comer"),
        versionDe: z.string().optional().describe("id del asset anterior si es una mejora"),
      }),
      execute: async ({ pedido, nombre, versionDe }) =>
        crearAsset({ usuarioId, tipo, prompt: pedido, nombre, versionDe }),
    });

  const tiene = (l: string) => desbloqueos.includes(l);
  const disponible = (t: TipoAsset) => tiene(`herramienta:${t}`) && proveedorPara(t) !== null;

  const pide = (h: HerramientaAI) => nivel.ai?.herramientas.includes(h) ?? false;

  return {
    ...(pide("proponerRegla") && { proponerRegla }),
    ...(pide("repreguntar") && { repreguntar }),
    ...(pide("crearSprite") && disponible("sprite") && { crearSprite: creador("sprite", "Genera un dibujo (sprite) pixel art para el juego.") }),
    ...(pide("crearSonido") && disponible("sonido") && { crearSonido: creador("sonido", "Genera un efecto de sonido corto (1-3 segundos).") }),
    ...(pide("crearMusica") && disponible("musica") && { crearMusica: creador("musica", "Genera una música de fondo en loop.") }),
  };
}
