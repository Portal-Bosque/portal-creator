import type { ProveedorAssets } from "../tipos";

/**
 * Suno: música de fondo.
 * TODO (tarea T7): confirmar si hay API oficial utilizable. Si no, la música sale por ElevenLabs
 * (ya registrado como alternativa) o los chicos la generan en suno.com y la suben con `cargar`.
 */
export const suno: ProveedorAssets = {
  id: "suno",
  tipos: ["musica"],
  configurado: () => Boolean(process.env.SUNO_API_KEY),
  async generar() {
    return { estado: "error", mensaje: "Suno todavía no está conectado" };
  },
};
