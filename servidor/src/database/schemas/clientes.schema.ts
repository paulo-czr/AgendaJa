import {
	pgTable,
	serial,
	varchar,
	text,
	integer,
	timestamp,
	index,
	uniqueIndex,
} from 'drizzle-orm/pg-core';
import { sql, type InferSelectModel, type InferInsertModel } from 'drizzle-orm';
import { organizacoes } from './organizacoes.schema';
import { usuarios } from './usuarios.schema';

/**
 * Ficha de cliente mantida por uma organização. Pode estar vinculada à conta
 * do cliente (`id_usuario`) quando ele agenda pelo sistema; a conta continua
 * sendo do cliente, e a empresa edita apenas a própria ficha.
 */
export const clientes = pgTable(
	'clientes',
	{
		id: serial('id').primaryKey(),
		idOrganizacao: integer('id_organizacao')
			.notNull()
			.references(() => organizacoes.id, { onDelete: 'cascade' }),
		idUsuario: integer('id_usuario').references(() => usuarios.id, {
			onDelete: 'set null',
		}),
		nome: varchar('nome', { length: 150 }).notNull(),
		// Somente dígitos (DDD + número).
		telefone: varchar('telefone', { length: 20 }).notNull(),
		email: varchar('email', { length: 255 }),
		// Anotações internas da empresa; o cliente nunca as vê.
		observacoes: text('observacoes'),
		criadoEm: timestamp('criado_em', { withTimezone: true })
			.defaultNow()
			.notNull(),
		atualizadoEm: timestamp('atualizado_em', { withTimezone: true })
			.defaultNow()
			.notNull(),
		// Exclusão lógica: preserva o histórico de agendamentos.
		excluidoEm: timestamp('excluido_em', { withTimezone: true }),
	},
	(tabela) => [
		index('clientes_id_organizacao_idx').on(tabela.idOrganizacao),
		// Uma conta tem no máximo uma ficha em cada empresa.
		uniqueIndex('clientes_organizacao_usuario_unico')
			.on(tabela.idOrganizacao, tabela.idUsuario)
			.where(sql`${tabela.idUsuario} is not null`),
	],
);

export type Cliente = InferSelectModel<typeof clientes>;
export type NovoCliente = InferInsertModel<typeof clientes>;
