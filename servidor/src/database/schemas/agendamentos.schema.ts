import {
	pgTable,
	pgEnum,
	serial,
	text,
	integer,
	timestamp,
	index,
} from 'drizzle-orm/pg-core';
import type { InferSelectModel, InferInsertModel } from 'drizzle-orm';
import { clientes } from './clientes.schema';
import { servicos } from './servicos.schema';

/**
 * Ciclo de vida operacional de um agendamento.
 */
export const agendamentoStatusEnum = pgEnum('agendamento_status', [
	'pendente',
	'confirmado',
	'cancelado',
	'concluido',
]);

/**
 * Registro de agendamento vinculando a ficha do cliente (da organização) e o
 * serviço em um intervalo de data e hora.
 */
export const agendamentos = pgTable('agendamentos', {
	id: serial('id').primaryKey(),
	idCliente: integer('id_cliente')
		.notNull()
		.references(() => clientes.id, { onDelete: 'restrict' }),
	idServico: integer('id_servico')
		.notNull()
		.references(() => servicos.id, { onDelete: 'restrict' }),
	dataHoraInicio: timestamp('data_hora_inicio', {
		withTimezone: true,
	}).notNull(),
	dataHoraFim: timestamp('data_hora_fim', {
		withTimezone: true,
	}).notNull(),
	status: agendamentoStatusEnum('status').default('pendente').notNull(),
	observacoes: text('observacoes'),
	concluidoEm: timestamp('concluido_em', { withTimezone: true }),
	criadoEm: timestamp('criado_em', { withTimezone: true })
		.defaultNow()
		.notNull(),
	atualizadoEm: timestamp('atualizado_em', { withTimezone: true })
		.defaultNow()
		.notNull(),
},
(tabela) => [
	index('agendamentos_id_servico_inicio_idx').on(
		tabela.idServico,
		tabela.dataHoraInicio,
	),
	index('agendamentos_id_cliente_idx').on(tabela.idCliente),
]);

export type Agendamento = InferSelectModel<typeof agendamentos>;
export type NovoAgendamento = InferInsertModel<typeof agendamentos>;
