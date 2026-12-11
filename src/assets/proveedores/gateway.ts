import "server-only";
import { gateway, generateImage } from "ai";
import type { ProveedorAssets } from "../tipos";

/**
 * Sprites con un modelo de imágenes del Vercel AI Gateway. Usa la misma autenticación que
 * el texto (OIDC en Vercel, AI_GATEWAY_API_KEY en local), así no hace falta otra key.
 * El modelo se cambia con AI_IMAGE_MODEL.
 */
const MODELO = process.env.AI_IMAGE_MODEL ?? "openai/gpt-image-2";

const estilo = (pedido: string) =>
  `Pixel art game sprite, 16-bit retro style, kid friendly. ${pedido}. ` +
  "One single object, centered, filling most of the image, seen from above or from the front. " +
  "Plain flat pure white background, no shadow, no text, no frame.";

export const gatewaySprites: ProveedorAssets = {
  id: "ai-gateway",
  tipos: ["sprite"],
  configurado: () => process.env.AI_SPRITES !== "no",
  async generar({ prompt }) {
    try {
      const { image } = await generateImage({
        model: gateway.image(MODELO),
        prompt: estilo(prompt),
        size: "1024x1024",
        providerOptions: { openai: { quality: "low", background: "transparent", output_format: "png" } },
      });
      return { estado: "listo", datos: image.uint8Array.slice().buffer, contentType: image.mediaType || "image/png", extension: "png" };
    } catch (e) {
      console.error("sprite", e);
      return { estado: "error", mensaje: "No pude dibujarlo. Probá describirlo de otra forma." };
    }
  },
};
