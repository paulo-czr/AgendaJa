import { relations } from 'drizzle-orm';
import { usuarios } from './usuarios.schema';
import { organizacoes } from './organizacoes.schema';
import { clientes } from './clientes.schema';
import { categoriasServicos } from './categorias-servicos.schema';
import { servicos } from './servicos.schema';
import { agendamentos } from './agendamentos.schema';
import {
	configuracoesAgenda,
	bloqueiosAgenda,
} from './configuracoes-agenda.schema';
import { relatorios } from './relatorios.schema';
import { tokensAutenticacao } from './autenticacao.schema';

/**
 * Relações de usuários com organizações administradas, fichas de cliente vinculadas e laudos.
 */
export const usuariosRelations = relations(usuarios, ({ many }) => ({
	organizacoes: many(organizacoes),
	fichasCliente: many(clientes),
	relatoriosComoCliente: many(relatorios, { relationName: 'cliente_relatorio' }),
	relatoriosGerados: many(relatorios, { relationName: 'usuario_relatorio' }),
	tokensAutenticacao: many(tokensAutenticacao),
}));

/**
 * Relações da organização com seu proprietário, catálogo de serviços e regras de agenda.
 */
export const organizacoesRelations = relations(
	organizacoes,
	({ one, many }) => ({
		usuario: one(usuarios, {
			fields: [organizacoes.idUsuario],
			references: [usuarios.id],
		}),
		servicos: many(servicos),
		clientes: many(clientes),
		categoriasServicos: many(categoriasServicos),
		configuracoesAgenda: many(configuracoesAgenda),
		bloqueiosAgenda: many(bloqueiosAgenda),
	}),
);

/**
 * Relações de categorias de serviços com a organização proprietária e os serviços vinculados.
 */
export const categoriasServicosRelations = relations(
	categoriasServicos,
	({ one, many }) => ({
		organizacao: one(organizacoes, {
			fields: [categoriasServicos.idOrganizacao],
			references: [organizacoes.id],
		}),
		servicos: many(servicos),
	}),
);

/**
 * Relações de serviços com a organização provedora, categoria, agendamentos e relatórios associados.
 */
export const servicosRelations = relations(servicos, ({ one, many }) => ({
	organizacao: one(organizacoes, {
		fields: [servicos.idOrganizacao],
		references: [organizacoes.id],
	}),
	categoria: one(categoriasServicos, {
		fields: [servicos.idCategoria],
		references: [categoriasServicos.id],
	}),
	agendamentos: many(agendamentos),
	relatorios: many(relatorios),
}));

/**
 * Relações da ficha de cliente com a organização, a conta vinculada e os agendamentos.
 */
export const clientesRelations = relations(clientes, ({ one, many }) => ({
	organizacao: one(organizacoes, {
		fields: [clientes.idOrganizacao],
		references: [organizacoes.id],
	}),
	usuario: one(usuarios, {
		fields: [clientes.idUsuario],
		references: [usuarios.id],
	}),
	agendamentos: many(agendamentos),
}));

/**
 * Relações de agendamentos com a ficha do cliente, serviço contratado e relatório técnico.
 */
export const agendamentosRelations = relations(agendamentos, ({ one }) => ({
	cliente: one(clientes, {
		fields: [agendamentos.idCliente],
		references: [clientes.id],
	}),
	servico: one(servicos, {
		fields: [agendamentos.idServico],
		references: [servicos.id],
	}),
	relatorio: one(relatorios, {
		fields: [agendamentos.id],
		references: [relatorios.idAgendamento],
	}),
}));

/**
 * Relação de configurações de grade semanal com a organização proprietária.
 */
export const configuracoesAgendaRelations = relations(
	configuracoesAgenda,
	({ one }) => ({
		organizacao: one(organizacoes, {
			fields: [configuracoesAgenda.idOrganizacao],
			references: [organizacoes.id],
		}),
	}),
);

/**
 * Relação de bloqueios pontuais com a organização proprietária.
 */
export const bloqueiosAgendaRelations = relations(
	bloqueiosAgenda,
	({ one }) => ({
		organizacao: one(organizacoes, {
			fields: [bloqueiosAgenda.idOrganizacao],
			references: [organizacoes.id],
		}),
	}),
);

/**
 * Relações de relatórios pós-atendimento vinculando cliente, serviço, prestador e agendamento.
 */
export const relatoriosRelations = relations(relatorios, ({ one }) => ({
	cliente: one(usuarios, {
		fields: [relatorios.idCliente],
		references: [usuarios.id],
		relationName: 'cliente_relatorio',
	}),
	servico: one(servicos, {
		fields: [relatorios.idServico],
		references: [servicos.id],
	}),
	usuario: one(usuarios, {
		fields: [relatorios.idUsuario],
		references: [usuarios.id],
		relationName: 'usuario_relatorio',
	}),
	agendamento: one(agendamentos, {
		fields: [relatorios.idAgendamento],
		references: [agendamentos.id],
	}),
}));

/**
 * Relação do token de autenticação com o usuário titular.
 */
export const tokensAutenticacaoRelations = relations(
	tokensAutenticacao,
	({ one }) => ({
		usuario: one(usuarios, {
			fields: [tokensAutenticacao.idUsuario],
			references: [usuarios.id],
		}),
	}),
);
