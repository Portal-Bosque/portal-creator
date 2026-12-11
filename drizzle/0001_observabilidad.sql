CREATE TABLE "actividad_actual" (
	"usuario_id" uuid PRIMARY KEY NOT NULL,
	"clase_id" uuid,
	"sesion_id" uuid,
	"nivel" text,
	"ultima_actividad" timestamp NOT NULL,
	"ultima_entrada" text,
	"ultimo_error" text,
	"racha_errores" integer DEFAULT 0 NOT NULL,
	"errores_desde" timestamp
);
--> statement-breakpoint
CREATE TABLE "resumen_dia" (
	"usuario_id" uuid NOT NULL,
	"dia" date NOT NULL,
	"nivel" text,
	"comandos" integer DEFAULT 0 NOT NULL,
	"errores" integer DEFAULT 0 NOT NULL,
	"segundos_activos" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "resumen_dia_usuario_id_dia_pk" PRIMARY KEY("usuario_id","dia")
);
--> statement-breakpoint
ALTER TABLE "eventos" ADD COLUMN "clase_id" uuid;--> statement-breakpoint
ALTER TABLE "eventos" ADD COLUMN "sesion_id" uuid;--> statement-breakpoint
ALTER TABLE "actividad_actual" ADD CONSTRAINT "actividad_actual_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "actividad_actual" ADD CONSTRAINT "actividad_actual_clase_id_clases_id_fk" FOREIGN KEY ("clase_id") REFERENCES "public"."clases"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resumen_dia" ADD CONSTRAINT "resumen_dia_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "actividad_clase_idx" ON "actividad_actual" USING btree ("clase_id");--> statement-breakpoint
ALTER TABLE "eventos" ADD CONSTRAINT "eventos_clase_id_clases_id_fk" FOREIGN KEY ("clase_id") REFERENCES "public"."clases"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "eventos_clase_fecha_idx" ON "eventos" USING btree ("clase_id","creado_en");--> statement-breakpoint
CREATE INDEX "eventos_errores_idx" ON "eventos" USING btree ("usuario_id","creado_en") WHERE "eventos"."tipo" = 'error';