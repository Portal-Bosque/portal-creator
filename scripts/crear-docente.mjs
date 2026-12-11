// Crea la primera clase y la cuenta del docente.
// Uso: DATABASE_URL=... node scripts/crear-docente.mjs <usuario> <nombre> <pin> "<nombre de la clase>"
import { neon } from "@neondatabase/serverless";
import { randomBytes, scryptSync } from "node:crypto";

const [usuario, nombre, pin, clase = "Mi clase"] = process.argv.slice(2);
if (!usuario || !nombre || !/^\d{4,6}$/.test(pin ?? "")) {
  console.error('Uso: node scripts/crear-docente.mjs <usuario> <nombre> <pin> "<clase>"');
  process.exit(1);
}
const salt = randomBytes(16);
const hash = `scrypt$${salt.toString("base64")}$${scryptSync(pin, salt, 32).toString("base64")}`;
const sql = neon(process.env.DATABASE_URL ?? process.env.PORTAL_CREATOR_DATABASE_URL);
const [c] = await sql`insert into clases (nombre) values (${clase}) returning id`;
await sql`insert into usuarios (usuario, nombre_visible, pin_hash, rol, clase_id)
          values (${usuario.toLowerCase()}, ${nombre}, ${hash}, 'docente', ${c.id})`;
console.log(`Listo: docente "${usuario}" en la clase "${clase}".`);
