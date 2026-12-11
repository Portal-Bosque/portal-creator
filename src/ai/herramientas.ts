import "server-only";
import { tool } from "ai";
import { z } from "zod";
import { crearAsset } from "@/assets/servicio";
import { proveedorPara } from "@/assets/proveedores";
import type { TipoAsset } from "@/assets/tipos";

/**
 * Herramientas que la AI puede usar. Cuáles se ofrecen depende de las llaves del chico:
 * en el nivel 6 solo proponerRegla; en el 8 se suma crearSprite, etc.
 */
export function herramientasPara(usuarioId: string, desbloqueos: string[]) {
  const proponerRegla = tool({
    description:
      "Propone UNA regla para el juego del chico, con la sintaxis: si <condición> [ <acciones> ]. " +
      "No la agrega al juego: se la muestra al chico para que la lea, prediga qué pasa y la escriba él.",
    inputSchema: z.object({
      regla: z.string().describe("La regla, ej: si come_manzana [ velocidad = velocidad + 1 ]"),
      explicacion: z.string().describe("Qué hace cada parte, en una oración simple"),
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

  return {
    proponerRegla,
    ...(disponible("sprite") && { crearSprite: creador("sprite", "Genera un dibujo (sprite) pixel art para el juego.") }),
    ...(disponible("sonido") && { crearSonido: creador("sonido", "Genera un efecto de sonido corto (1-3 segundos).") }),
    ...(disponible("musica") && { crearMusica: creador("musica", "Genera una música de fondo en loop.") }),
  };
}
