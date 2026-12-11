CREATE TYPE "public"."estado_asset" AS ENUM('pendiente', 'listo', 'error');--> statement-breakpoint
CREATE TYPE "public"."rol" AS ENUM('chico', 'docente');--> statement-breakpoint
CREATE TYPE "public"."tipo_asset" AS ENUM('sprite', 'sonido', 'musica');--> statement-breakpoint
CREATE TABLE "assets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"usuario_id" uuid NOT NULL,
	"tipo" "tipo_asset" NOT NULL,
	"proveedor" text NOT NULL,
	"prompt" text NOT NULL,
	"version_de" uuid,
	"estado" "estado_asset" DEFAULT 'pendiente' NOT NULL,
	"trabajo_externo" text,
	"url" text,
	"nombre" text,
	"creado_en" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "clases" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nombre" text NOT NULL,
	"creada_en" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "conversaciones" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"usuario_id" uuid NOT NULL,
	"titulo" text,
	"creada_en" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "desafios" (
	"usuario_id" uuid NOT NULL,
	"desafio_id" text NOT NULL,
	"estrellas" integer NOT NULL,
	"comandos_usados" integer,
	"intentos" integer DEFAULT 1 NOT NULL,
	"completado_en" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "desafios_usuario_id_desafio_id_pk" PRIMARY KEY("usuario_id","desafio_id")
);
--> statement-breakpoint
CREATE TABLE "eventos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"usuario_id" uuid NOT NULL,
	"tipo" text NOT NULL,
	"nivel" text,
	"datos" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"creado_en" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mensajes" (
	"id" text PRIMARY KEY NOT NULL,
	"conversacion_id" uuid NOT NULL,
	"rol" text NOT NULL,
	"partes" jsonb NOT NULL,
	"creado_en" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "progreso" (
	"usuario_id" uuid PRIMARY KEY NOT NULL,
	"nivel" text DEFAULT 'n0-tortuga' NOT NULL,
	"puntos" integer DEFAULT 0 NOT NULL,
	"desbloqueos" text[] DEFAULT '{}' NOT NULL,
	"estado" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"actualizado_en" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "uso_ai" (
	"usuario_id" uuid NOT NULL,
	"dia" date NOT NULL,
	"mensajes" integer DEFAULT 0 NOT NULL,
	"tokens_entrada" integer DEFAULT 0 NOT NULL,
	"tokens_salida" integer DEFAULT 0 NOT NULL,
	"assets" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "uso_ai_usuario_id_dia_pk" PRIMARY KEY("usuario_id","dia")
);
--> statement-breakpoint
CREATE TABLE "usuarios" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"usuario" text NOT NULL,
	"nombre_visible" text NOT NULL,
	"pin_hash" text NOT NULL,
	"rol" "rol" DEFAULT 'chico' NOT NULL,
	"clase_id" uuid,
	"intentos_fallidos" integer DEFAULT 0 NOT NULL,
	"bloqueado_hasta" timestamp,
	"version_sesion" integer DEFAULT 1 NOT NULL,
	"creado_en" timestamp DEFAULT now() NOT NULL,
	"ultimo_ingreso" timestamp
);
--> statement-breakpoint
ALTER TABLE "assets" ADD CONSTRAINT "assets_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversaciones" ADD CONSTRAINT "conversaciones_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "desafios" ADD CONSTRAINT "desafios_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "eventos" ADD CONSTRAINT "eventos_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mensajes" ADD CONSTRAINT "mensajes_conversacion_id_conversaciones_id_fk" FOREIGN KEY ("conversacion_id") REFERENCES "public"."conversaciones"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "progreso" ADD CONSTRAINT "progreso_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "uso_ai" ADD CONSTRAINT "uso_ai_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "usuarios" ADD CONSTRAINT "usuarios_clase_id_clases_id_fk" FOREIGN KEY ("clase_id") REFERENCES "public"."clases"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "assets_usuario_idx" ON "assets" USING btree ("usuario_id","creado_en");--> statement-breakpoint
CREATE INDEX "eventos_usuario_fecha_idx" ON "eventos" USING btree ("usuario_id","creado_en");--> statement-breakpoint
CREATE INDEX "mensajes_conversacion_idx" ON "mensajes" USING btree ("conversacion_id","creado_en");--> statement-breakpoint
CREATE UNIQUE INDEX "usuarios_usuario_idx" ON "usuarios" USING btree ("usuario");