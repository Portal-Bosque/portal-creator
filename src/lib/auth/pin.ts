import "server-only";
import { scrypt, randomBytes, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt) as (pwd: string, salt: Buffer, len: number) => Promise<Buffer>;

/** PIN de 4 a 6 dígitos. Corto a propósito (chicos de 8): la seguridad la da el bloqueo por intentos. */
export const PIN_VALIDO = /^\d{4,6}$/;
export const MAX_INTENTOS = 5;
export const MINUTOS_BLOQUEO = 10;

export async function hashPin(pin: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scryptAsync(pin, salt, 32);
  return `scrypt$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export async function verificarPin(pin: string, guardado: string): Promise<boolean> {
  const [alg, saltB64, hashB64] = guardado.split("$");
  if (alg !== "scrypt" || !saltB64 || !hashB64) return false;
  const esperado = Buffer.from(hashB64, "base64");
  const hash = await scryptAsync(pin, Buffer.from(saltB64, "base64"), esperado.length);
  return timingSafeEqual(hash, esperado);
}
