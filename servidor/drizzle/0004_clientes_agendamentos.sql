CREATE TABLE "clientes" (
	"id" serial PRIMARY KEY NOT NULL,
	"id_organizacao" integer NOT NULL,
	"id_usuario" integer,
	"nome" varchar(150) NOT NULL,
	"telefone" varchar(20) NOT NULL,
	"email" varchar(255),
	"observacoes" text,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"excluido_em" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "agendamentos" DROP CONSTRAINT "agendamentos_id_cliente_usuarios_id_fk";
--> statement-breakpoint
ALTER TABLE "clientes" ADD CONSTRAINT "clientes_id_organizacao_organizacoes_id_fk" FOREIGN KEY ("id_organizacao") REFERENCES "public"."organizacoes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clientes" ADD CONSTRAINT "clientes_id_usuario_usuarios_id_fk" FOREIGN KEY ("id_usuario") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "clientes_id_organizacao_idx" ON "clientes" USING btree ("id_organizacao");--> statement-breakpoint
CREATE UNIQUE INDEX "clientes_organizacao_usuario_unico" ON "clientes" USING btree ("id_organizacao","id_usuario") WHERE "clientes"."id_usuario" is not null;--> statement-breakpoint
-- Migração de dados (manual): agendamentos já existentes apontavam para usuarios.id.
-- Cria uma ficha por (organização do serviço, usuário) e reaponta id_cliente para ela.
INSERT INTO "clientes" ("id_organizacao", "id_usuario", "nome", "telefone", "email")
SELECT DISTINCT ON (s."id_organizacao", u."id")
	s."id_organizacao", u."id", u."nome", regexp_replace(u."telefone", '\D', '', 'g'), lower(u."email")
FROM "agendamentos" a
JOIN "servicos" s ON s."id" = a."id_servico"
JOIN "usuarios" u ON u."id" = a."id_cliente";--> statement-breakpoint
UPDATE "agendamentos" a
SET "id_cliente" = c."id"
FROM "servicos" s, "clientes" c
WHERE s."id" = a."id_servico"
	AND c."id_organizacao" = s."id_organizacao"
	AND c."id_usuario" = a."id_cliente";--> statement-breakpoint
ALTER TABLE "agendamentos" ADD CONSTRAINT "agendamentos_id_cliente_clientes_id_fk" FOREIGN KEY ("id_cliente") REFERENCES "public"."clientes"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "agendamentos_id_servico_inicio_idx" ON "agendamentos" USING btree ("id_servico","data_hora_inicio");--> statement-breakpoint
CREATE INDEX "agendamentos_id_cliente_idx" ON "agendamentos" USING btree ("id_cliente");