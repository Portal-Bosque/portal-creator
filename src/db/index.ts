import "server-only";
import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema";

let _db: NeonHttpDatabase<typeof schema> | null = null;

/** Conexión perezosa: así el build no necesita DATABASE_URL. */
export function db() {
  if (!_db) {
    const url = process.env.DATABASE_URL ?? process.env.PORTAL_CREATOR_DATABASE_URL;
    if (!url) throw new Error("Falta DATABASE_URL (ver .env.example)");
    _db = drizzle({ client: neon(url), schema });
  }
  return _db;
}

export { schema };
