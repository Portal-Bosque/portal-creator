import type { ProveedorAssets, TipoAsset } from "../tipos";
import { elevenlabs } from "./elevenlabs";
import { gatewaySprites } from "./gateway";
import { gatewayAudio } from "./gateway-audio";
import { spritecook } from "./spritecook";
import { suno } from "./suno";

/** Orden de preferencia por tipo: se usa el primero que esté configurado. */
const PREFERENCIA: Record<TipoAsset, ProveedorAssets[]> = {
  sprite: [gatewaySprites, spritecook],
  sonido: [gatewayAudio, elevenlabs],
  musica: [gatewayAudio, suno, elevenlabs],
};

export function proveedorPara(tipo: TipoAsset): ProveedorAssets | null {
  return PREFERENCIA[tipo].find((p) => p.configurado()) ?? null;
}
