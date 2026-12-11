import type { ProveedorAssets } from "../tipos";

/**
 * SpriteCook: alternativa futura para sprites. HOY NO SE USA: los sprites salen del AI Gateway (gateway.ts).
 * TODO (tarea T7): conectar con la API de SpriteCook (generar → job → consultar → PNG sin fondo)
 * y recién ahí cambiar `configurado` para que mire SPRITECOOK_API_KEY.
 */
export const spritecook: ProveedorAssets = {
  id: "spritecook",
  tipos: ["sprite"],
  configurado: () => false,
  async generar() {
    return { estado: "error", mensaje: "SpriteCook todavía no está conectado" };
  },
};
