// Corre antes de `next build` (ver package.json): aplica las migraciones de drizzle/ y,
// si no hay ningún docente todavía, crea el primero con PRIMER_DOCENTE_USUARIO y PRIMER_DOCENTE_PIN.
// Sin DATABASE_URL no hace nada, así el build anda igual en local o en CI.
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { migrate } from "drizzle-orm/neon-http/migrator";
import { randomBytes, scryptSync } from "node:crypto";

const url = process.env.DATABASE_URL ?? process.env.PORTAL_CREATOR_DATABASE_URL;
if (!url) {
  console.log("migrar: sin DATABASE_URL, no se migra.");
  process.exit(0);
}

const sql = neon(url);
await migrate(drizzle({ client: sql }), { migrationsFolder: "drizzle" });
console.log("migrar: migraciones aplicadas.");

const usuario = process.env.PRIMER_DOCENTE_USUARIO?.toLowerCase();
const pin = process.env.PRIMER_DOCENTE_PIN;
if (usuario && pin && /^\d{4,6}$/.test(pin)) {
  const [{ n }] = await sql`select count(*)::int as n from usuarios where rol = 'docente'`;
  if (n === 0) {
    const salt = randomBytes(16);
    const hash = `scrypt$${salt.toString("base64")}$${scryptSync(pin, salt, 32).toString("base64")}`;
    const [c] = await sql`insert into clases (nombre) values ('Mi clase') returning id`;
    await sql`insert into usuarios (usuario, nombre_visible, pin_hash, rol, clase_id)
              values (${usuario}, ${usuario}, ${hash}, 'docente', ${c.id})`;
    console.log(`migrar: docente "${usuario}" creado.`);
  }
}
