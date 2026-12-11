import type { ProveedorAssets } from "../tipos";

/**
 * ElevenLabs: efectos de sonido (y música como alternativa a Suno).
 * TODO (tarea T7): verificar endpoints y parámetros contra la doc actual antes de usar en clase.
 */
export const elevenlabs: ProveedorAssets = {
  id: "elevenlabs",
  tipos: ["sonido", "musica"],
  configurado: () => Boolean(process.env.ELEVENLABS_API_KEY),
  async generar({ tipo, prompt }) {
    const key = process.env.ELEVENLABS_API_KEY!;
    const [url, body] =
      tipo === "sonido"
        ? ["https://api.elevenlabs.io/v1/sound-generation", { text: prompt, duration_seconds: 2 }]
        : ["https://api.elevenlabs.io/v1/music", { prompt, music_length_ms: 30_000 }];
    const r = await fetch(url, {
      method: "POST",
      headers: { "xi-api-key": key, "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!r.ok) return { estado: "error", mensaje: `ElevenLabs respondió ${r.status}` };
    return { estado: "listo", datos: await r.arrayBuffer(), contentType: "audio/mpeg", extension: "mp3" };
  },
};
