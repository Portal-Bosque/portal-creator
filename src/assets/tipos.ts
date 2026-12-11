export type TipoAsset = "sprite" | "sonido" | "musica";

export type PedidoAsset = { tipo: TipoAsset; prompt: string };

export type RespuestaProveedor =
  | { estado: "listo"; datos: ArrayBuffer; contentType: string; extension: string }
  | { estado: "pendiente"; trabajoExterno: string } // generación larga: se consulta después
  | { estado: "error"; mensaje: string };

/**
 * Contrato que cumple cada servicio externo (AI Gateway, ElevenLabs, SpriteCook, Suno...).
 * Para cambiar de proveedor se escribe otra implementación y se registra en proveedores/index.ts.
 */
export interface ProveedorAssets {
  id: string;
  tipos: TipoAsset[];
  /** false si falta la API key: el servicio queda apagado y la AI no ofrece esa herramienta. */
  configurado(): boolean;
  generar(pedido: PedidoAsset): Promise<RespuestaProveedor>;
  consultar?(trabajoExterno: string): Promise<RespuestaProveedor>;
}
