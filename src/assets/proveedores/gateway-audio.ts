import "server-only";
import { gateway, generateSpeech } from "ai";
import type { ProveedorAssets } from "../tipos";

/**
 * Sonidos y música de ElevenLabs a través del Vercel AI Gateway: misma autenticación que el texto
 * (OIDC en Vercel, AI_GATEWAY_API_KEY en local), sin key de ElevenLabs.
 * Modelos: AI_SONIDO_MODEL (efectos) y AI_MUSICA_MODEL (música). Se apaga con AI_AUDIO=no.
 */
const SONIDO = process.env.AI_SONIDO_MODEL ?? "elevenlabs/sound-effects-v2";
const MUSICA = process.env.AI_MUSICA_MODEL ?? "elevenlabs/music-v2.5";

export const gatewayAudio: ProveedorAssets = {
  id: "ai-gateway",
  tipos: ["sonido", "musica"],
  configurado: () => process.env.AI_AUDIO !== "no",
  async generar({ tipo, prompt }) {
    try {
      const { audio } =
        tipo === "sonido"
          ? await generateSpeech({
              model: gateway.speech(SONIDO),
              text: `Short video game sound effect, retro arcade style: ${prompt}`,
              providerOptions: { elevenlabs: { durationSeconds: 1.5, promptInfluence: 0.6 } },
            })
          : await generateSpeech({
              model: gateway.speech(MUSICA),
              text: `Instrumental background music for a kids' retro video game, seamless loop, no vocals: ${prompt}`,
              providerOptions: { elevenlabs: { musicLengthMs: 15_000 } },
            });
      return {
        estado: "listo",
        datos: audio.uint8Array.slice().buffer,
        contentType: audio.mediaType || "audio/mpeg",
        extension: "mp3",
      };
    } catch (e) {
      console.error("gateway-audio", e);
      return { estado: "error", mensaje: "PORTAL no pudo crear el sonido. Probá de nuevo en un rato." };
    }
  },
};
