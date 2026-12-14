import {
  pgTable,
  pgEnum,
  uuid,
  text,
  integer,
  timestamp,
  jsonb,
  date,
  primaryKey,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

/**
 * Esquema de datos. La progresión (qué niveles existen y qué desbloquean) vive en
 * código, en src/game/levels.ts. La DB guarda solo dónde está cada chico.
 */

export const rolEnum = pgEnum("rol", ["chico", "docente"]);

/** Una clase del taller. El docente crea las cuentas de sus chicos dentro de una clase. */
export const clases = pgTable("clases", {
  id: uuid("id").primaryKey().defaultRandom(),
  nombre: text("nombre").notNull(),
  creadaEn: timestamp("creada_en").notNull().defaultNow(),
});

export const usuarios = pgTable(
  "usuarios",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    usuario: text("usuario").notNull(), // siempre en minúsculas
    nombreVisible: text("nombre_visible").notNull(),
    pinHash: text("pin_hash").notNull(), // scrypt, ver src/lib/auth/pin.ts
    rol: rolEnum("rol").notNull().default("chico"),
    claseId: uuid("clase_id").references(() => clases.id),
    // Seguridad del login con PIN (4 a 6 dígitos): bloqueo tras varios intentos.
    intentosFallidos: integer("intentos_fallidos").notNull().default(0),
    bloqueadoHasta: timestamp("bloqueado_hasta"),
    // Subir este número invalida todas las sesiones abiertas (ej. cuando el docente cambia el PIN).
    versionSesion: integer("version_sesion").notNull().default(1),
    creadoEn: timestamp("creado_en").notNull().defaultNow(),
    ultimoIngreso: timestamp("ultimo_ingreso"),
  },
  (t) => [uniqueIndex("usuarios_usuario_idx").on(t.usuario)],
);

/** Una fila por chico: dónde está en la progresión. */
export const progreso = pgTable("progreso", {
  usuarioId: uuid("usuario_id")
    .primaryKey()
    .references(() => usuarios.id, { onDelete: "cascade" }),
  nivel: text("nivel").notNull().default("n0-tortuga"), // id de nivel en src/game/levels.ts
  puntos: integer("puntos").notNull().default(0),
  // Llaves desbloqueadas: "cmd:repetir", "modo:ai", "herramienta:sprite", "premio:monitor-ambar"...
  desbloqueos: text("desbloqueos").array().notNull().default([]),
  // Estado libre del juego del chico (cajas, reglas de la viborita, forma de la tortuga, etc.).
  estado: jsonb("estado").$type<Record<string, unknown>>().notNull().default({}),
  actualizadoEn: timestamp("actualizado_en").notNull().defaultNow(),
});

/** Resultado de cada desafío (se guarda el mejor). */
export const desafios = pgTable(
  "desafios",
  {
    usuarioId: uuid("usuario_id")
      .notNull()
      .references(() => usuarios.id, { onDelete: "cascade" }),
    desafioId: text("desafio_id").notNull(),
    estrellas: integer("estrellas").notNull(),
    comandosUsados: integer("comandos_usados"),
    intentos: integer("intentos").notNull().default(1),
    completadoEn: timestamp("completado_en").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.usuarioId, t.desafioId] })],
);

/**
 * Bitácora de todo lo que hace el chico: comandos, errores, desbloqueos, pedidos a la AI.
 * Sirve para el panel del docente (cuánto tarda cada uno en cada nivel) y para ajustar la dificultad.
 */
export const eventos = pgTable(
  "eventos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    usuarioId: uuid("usuario_id")
      .notNull()
      .references(() => usuarios.id, { onDelete: "cascade" }),
    // Copiado del usuario para que la vista de la clase no necesite join.
    claseId: uuid("clase_id").references(() => clases.id, { onDelete: "set null" }),
    // Cada vez que el chico abre la terminal (para separar sesiones en el replay).
    sesionId: uuid("sesion_id"),
    tipo: text("tipo").notNull(), // "comando" | "error" | "sesion" | "nivel" | "desafio" | "ai" | "asset" ...
    nivel: text("nivel"),
    // Para "comando"/"error": { entrada, lineas: [[clase, texto], ...] } tal como se vio en la terminal.
    datos: jsonb("datos").$type<Record<string, unknown>>().notNull().default({}),
    creadoEn: timestamp("creado_en").notNull().defaultNow(),
  },
  (t) => [
    index("eventos_usuario_fecha_idx").on(t.usuarioId, t.creadoEn),
    index("eventos_clase_fecha_idx").on(t.claseId, t.creadoEn),
    index("eventos_errores_idx").on(t.usuarioId, t.creadoEn).where(sql`${t.tipo} = 'error'`),
  ],
);

/** Una fila por chico con lo último que hizo: alimenta la clase en vivo y el aviso de "trabado". */
export const actividadActual = pgTable(
  "actividad_actual",
  {
    usuarioId: uuid("usuario_id")
      .primaryKey()
      .references(() => usuarios.id, { onDelete: "cascade" }),
    claseId: uuid("clase_id").references(() => clases.id, { onDelete: "set null" }),
    sesionId: uuid("sesion_id"),
    nivel: text("nivel"),
    ultimaActividad: timestamp("ultima_actividad").notNull(),
    ultimaEntrada: text("ultima_entrada"),
    ultimoError: text("ultimo_error"),
    // Comandos seguidos con error, y desde cuándo.
    rachaErrores: integer("racha_errores").notNull().default(0),
    erroresDesde: timestamp("errores_desde"),
  },
  (t) => [index("actividad_clase_idx").on(t.claseId)],
);

/** Resumen por chico y por día (hora de Uruguay): el historial sin recorrer los eventos crudos. */
export const resumenDia = pgTable(
  "resumen_dia",
  {
    usuarioId: uuid("usuario_id")
      .notNull()
      .references(() => usuarios.id, { onDelete: "cascade" }),
    dia: date("dia").notNull(),
    nivel: text("nivel"),
    comandos: integer("comandos").notNull().default(0),
    errores: integer("errores").notNull().default(0),
    segundosActivos: integer("segundos_activos").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.usuarioId, t.dia] })],
);

/** Conversaciones con el asistente (modo comandos y modo AI comparten la misma pantalla). */
export const conversaciones = pgTable("conversaciones", {
  id: uuid("id").primaryKey().defaultRandom(),
  usuarioId: uuid("usuario_id")
    .notNull()
    .references(() => usuarios.id, { onDelete: "cascade" }),
  titulo: text("titulo"),
  creadaEn: timestamp("creada_en").notNull().defaultNow(),
});

export const mensajes = pgTable(
  "mensajes",
  {
    id: text("id").primaryKey(), // id del UIMessage del AI SDK
    conversacionId: uuid("conversacion_id")
      .notNull()
      .references(() => conversaciones.id, { onDelete: "cascade" }),
    rol: text("rol").notNull(), // "user" | "assistant" | "system"
    partes: jsonb("partes").notNull(), // UIMessage["parts"]
    creadoEn: timestamp("creado_en").notNull().defaultNow(),
  },
  (t) => [index("mensajes_conversacion_idx").on(t.conversacionId, t.creadoEn)],
);

export const tipoAssetEnum = pgEnum("tipo_asset", ["sprite", "sonido", "musica"]);
export const estadoAssetEnum = pgEnum("estado_asset", ["pendiente", "listo", "error"]);

/** Sprites, sonidos y música que generó cada chico. */
export const assets = pgTable(
  "assets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    usuarioId: uuid("usuario_id")
      .notNull()
      .references(() => usuarios.id, { onDelete: "cascade" }),
    tipo: tipoAssetEnum("tipo").notNull(),
    proveedor: text("proveedor").notNull(), // "ai-gateway" | "elevenlabs" | "spritecook" | "suno"
    prompt: text("prompt").notNull(),
    // Para enseñar a iterar: cada versión apunta a la anterior.
    versionDe: uuid("version_de"),
    estado: estadoAssetEnum("estado").notNull().default("pendiente"),
    trabajoExterno: text("trabajo_externo"), // id del job en el proveedor
    url: text("url"), // Vercel Blob
    nombre: text("nombre"), // "viborita", "manzana", "comer"...
    creadoEn: timestamp("creado_en").notNull().defaultNow(),
  },
  (t) => [index("assets_usuario_idx").on(t.usuarioId, t.creadoEn)],
);

/** Consumo diario de AI por chico, para cortar a tiempo y cuidar el gasto. */
export const usoAi = pgTable(
  "uso_ai",
  {
    usuarioId: uuid("usuario_id")
      .notNull()
      .references(() => usuarios.id, { onDelete: "cascade" }),
    dia: date("dia").notNull(),
    mensajes: integer("mensajes").notNull().default(0),
    tokensEntrada: integer("tokens_entrada").notNull().default(0),
    tokensSalida: integer("tokens_salida").notNull().default(0),
    assets: integer("assets").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.usuarioId, t.dia] })],
);

export type Usuario = typeof usuarios.$inferSelect;
export type Progreso = typeof progreso.$inferSelect;

/** Anotador del chico: notas sueltas para acordarse de lo que vio en clase. Se conservan entre clases. */
export const notas = pgTable(
  "notas",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    usuarioId: uuid("usuario_id")
      .notNull()
      .references(() => usuarios.id, { onDelete: "cascade" }),
    texto: text("texto").notNull(),
    // Nivel del recorrido en el que estaba cuando la escribió (para ordenar el repaso por clase).
    nivel: text("nivel"),
    creadaEn: timestamp("creada_en").notNull().defaultNow(),
    actualizadaEn: timestamp("actualizada_en").notNull().defaultNow(),
  },
  (t) => [index("notas_usuario_fecha_idx").on(t.usuarioId, t.creadaEn)],
);
