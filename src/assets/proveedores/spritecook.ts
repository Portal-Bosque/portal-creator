import type { ProveedorAssets } from "../tipos";

/**
 * SpriteCook: sprites pixel art para el juego.
 * TODO (tarea T7): conectar con la API de SpriteCook (generar → job → consultar → PNG sin fondo).
 */
export const spritecook: ProveedorAssets = {
  id: "spritecook",
  tipos: ["sprite"],
  configurado: () => Boolean(process.env.SPRITECOOK_API_KEY),
  async generar() {
    return { estado: "error", mensaje: "SpriteCook todavía no está conectado" };
  },
};
