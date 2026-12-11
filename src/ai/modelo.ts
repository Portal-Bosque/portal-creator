/**
 * Modelo vía Vercel AI Gateway: con un string "proveedor/modelo" alcanza.
 * En local usa AI_GATEWAY_API_KEY; en Vercel autentica solo (OIDC).
 * Cambiar de modelo = cambiar AI_MODEL, sin tocar código.
 */
export const MODELO = process.env.AI_MODEL ?? "anthropic/claude-sonnet-5.5";
