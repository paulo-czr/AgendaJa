import {
	ConflictException,
	Inject,
	Injectable,
	NotFoundException,
	UnprocessableEntityException,
} from '@nestjs/common';
import { and, asc, desc, eq, gte, gt, inArray, lt, sql } from 'drizzle-orm';
import {
	BANCO_DADOS,
	type BancoDados,
} from '../../database/banco-dados.module';
import { agendamentos } from '../../database/schemas/agendamentos.schema';
import { clientes } from '../../database/schemas/clientes.schema';
import {
	bloqueiosAgenda,
	configuracoesAgenda,
} from '../../database/schemas/configuracoes-agenda.schema';
import {
	organizacoes,
	type Organizacao,
} from '../../database/schemas/organizacoes.schema';
import { servicos, type Servico } from '../../database/schemas/servicos.schema';
import { usuarios } from '../../database/schemas/usuarios.schema';
import {
	ClientesServico,
	type ExecutorBanco,
} from '../clientes/clientes.service';
import { OrganizacoesServico } from '../organizacoes/organizacoes.service';
import {
	ANTECEDENCIA_MINIMA_CLIENTE_MS,
	STATUS_ATIVOS,
	dataLocalDe,
	diaSemanaDe,
	gerarHorariosLivres,
	intervaloDoDia,
	transicaoPermitida,
	type StatusAgendamento,
} from './disponibilidade';
import type {
	AgendarClienteDto,
	AgendarEmpresaDto,
} from './dtos/agendamentos.dto';

export interface AgendamentoEmpresa {
	id: number;
	dataHoraInicio: Date;
	dataHoraFim: Date;
	status: StatusAgendamento;
	observacoes: string | null;
	cliente: { id: number; nome: string; telefone: string; possuiConta: boolean };
	servico: { id: number; nome: string; precoCentavos: number };
}

export interface AgendamentoCliente {
	id: number;
	dataHoraInicio: Date;
	dataHoraFim: Date;
	status: StatusAgendamento;
	observacoes: string | null;
	podeCancelar: boolean;
	organizacao: {
		id: number;
		nomeFantasia: string;
		telefone: string | null;
		endereco: string | null;
	};
	servico: { id: number; nome: string; precoCentavos: number; duracaoMinutos: number };
}

const MENSAGEM_ANTECEDENCIA =
	'Agendamentos e cancelamentos pelo cliente precisam de pelo menos 2 horas de antecedência.';
const MENSAGEM_HORARIO_OCUPADO =
	'Este horário não está mais disponível. Escolha outro horário.';

/** Agendamentos do cliente aparecem até 90 dias à frente na vitrine. */
const LIMITE_DIAS_AGENDAMENTO_CLIENTE = 90;

@Injectable()
export class AgendamentosServico {
	constructor(
		@Inject(BANCO_DADOS) private readonly banco: BancoDados,
		private readonly organizacoes: OrganizacoesServico,
		private readonly clientes: ClientesServico,
	) {}

	/** Horários livres pelas regras do cliente (antecedência de 2 horas). */
	async horariosPublicos(idServico: number, data: string) {
		const { servico, organizacao } = await this.buscarServicoAtivo(
			this.banco,
			idServico,
		);
		const agora = Date.now();
		const limite = agora + LIMITE_DIAS_AGENDAMENTO_CLIENTE * 24 * 60 * 60 * 1000;
		if (intervaloDoDia(data).inicio.getTime() > limite) {
			return { data, horarios: [] };
		}

		const horarios = await this.calcularHorarios(
			this.banco,
			organizacao,
			servico,
			data,
			new Date(agora + ANTECEDENCIA_MINIMA_CLIENTE_MS),
		);
		return { data, horarios };
	}

	/** Horários livres para a empresa (sem a regra das 2 horas). */
	async horariosEmpresa(idUsuario: number, idServico: number, data: string) {
		const organizacao = await this.organizacoes.buscarPorUsuario(idUsuario);
		const { servico } = await this.buscarServicoAtivo(
			this.banco,
			idServico,
			organizacao.id,
		);
		const horarios = await this.calcularHorarios(
			this.banco,
			organizacao,
			servico,
			data,
			new Date(),
		);
		return { data, horarios };
	}

	async agendarPeloCliente(
		idUsuario: number,
		dados: AgendarClienteDto,
	): Promise<AgendamentoCliente> {
		if (dados.dataHoraInicio.getTime() - Date.now() < ANTECEDENCIA_MINIMA_CLIENTE_MS) {
			throw new UnprocessableEntityException(MENSAGEM_ANTECEDENCIA);
		}

		const [conta] = await this.banco
			.select({
				id: usuarios.id,
				nome: usuarios.nome,
				email: usuarios.email,
				telefone: usuarios.telefone,
			})
			.from(usuarios)
			.where(eq(usuarios.id, idUsuario))
			.limit(1);

		if (!conta) {
			throw new NotFoundException('Conta não encontrada.');
		}

		const idAgendamento = await this.banco.transaction(async (transacao) => {
			const { servico, organizacao } = await this.buscarServicoAtivo(
				transacao,
				dados.idServico,
			);
			await this.travarAgenda(transacao, organizacao.id);
			await this.garantirHorarioLivre(
				transacao,
				organizacao,
				servico,
				dados.dataHoraInicio,
				new Date(Date.now() + ANTECEDENCIA_MINIMA_CLIENTE_MS),
			);

			const ficha = await this.clientes.obterOuCriarParaUsuario(
				transacao,
				organizacao.id,
				conta,
			);

			return this.inserir(transacao, {
				idCliente: ficha.id,
				servico,
				dataHoraInicio: dados.dataHoraInicio,
				status: 'pendente',
				observacoes: dados.observacoes,
			});
		});

		const criado = (await this.listarDoCliente(idUsuario)).find(
			(agendamento) => agendamento.id === idAgendamento,
		);
		if (!criado) {
			throw new NotFoundException('Agendamento não encontrado.');
		}
		return criado;
	}

	async agendarPelaEmpresa(
		idUsuario: number,
		dados: AgendarEmpresaDto,
	): Promise<AgendamentoEmpresa> {
		const organizacao = await this.organizacoes.buscarPorUsuario(idUsuario);
		const ficha = await this.clientes.buscarDaOrganizacao(idUsuario, dados.idCliente);

		const idAgendamento = await this.banco.transaction(async (transacao) => {
			const { servico } = await this.buscarServicoAtivo(
				transacao,
				dados.idServico,
				organizacao.id,
			);
			await this.travarAgenda(transacao, organizacao.id);
			await this.garantirHorarioLivre(
				transacao,
				organizacao,
				servico,
				dados.dataHoraInicio,
				new Date(),
			);

			return this.inserir(transacao, {
				idCliente: ficha.id,
				servico,
				dataHoraInicio: dados.dataHoraInicio,
				status: 'confirmado',
				observacoes: dados.observacoes,
			});
		});

		return this.buscarDaEmpresa(organizacao.id, idAgendamento);
	}

	/** Agenda do dia local informado, em ordem de horário. */
	async listarDaEmpresa(idUsuario: number, data: string): Promise<AgendamentoEmpresa[]> {
		const organizacao = await this.organizacoes.buscarPorUsuario(idUsuario);
		const dia = intervaloDoDia(data);

		const linhas = await this.consultaEmpresa()
			.where(
				and(
					eq(servicos.idOrganizacao, organizacao.id),
					lt(agendamentos.dataHoraInicio, dia.fim),
					gt(agendamentos.dataHoraFim, dia.inicio),
				),
			)
			.orderBy(asc(agendamentos.dataHoraInicio), asc(agendamentos.id));

		return linhas.map((linha) => this.paraEmpresa(linha));
	}

	/** Agendamentos ativos dos próximos N dias a partir de amanhã, em ordem cronológica. */
	async listarFuturosDaEmpresa(
		idUsuario: number,
		dias = 7,
	): Promise<AgendamentoEmpresa[]> {
		const organizacao = await this.organizacoes.buscarPorUsuario(idUsuario);
		const hoje = intervaloDoDia(dataLocalDe(new Date()));
		const inicioJanela = hoje.fim;
		const fimJanela = new Date(inicioJanela.getTime() + dias * 24 * 60 * 60 * 1000);

		const linhas = await this.consultaEmpresa()
			.where(
				and(
					eq(servicos.idOrganizacao, organizacao.id),
					inArray(agendamentos.status, STATUS_ATIVOS),
					gte(agendamentos.dataHoraInicio, inicioJanela),
					lt(agendamentos.dataHoraInicio, fimJanela),
				),
			)
			.orderBy(asc(agendamentos.dataHoraInicio), asc(agendamentos.id));

		return linhas.map((linha) => this.paraEmpresa(linha));
	}

	async alterarStatus(
		idUsuario: number,
		idAgendamento: number,
		novoStatus: Exclude<StatusAgendamento, 'pendente'>,
	): Promise<AgendamentoEmpresa> {
		const organizacao = await this.organizacoes.buscarPorUsuario(idUsuario);
		const atual = await this.buscarDaEmpresa(organizacao.id, idAgendamento);

		if (!transicaoPermitida(atual.status, novoStatus)) {
			throw new UnprocessableEntityException(
				`Não é possível mudar um agendamento ${ROTULO_STATUS[atual.status]} para ${ROTULO_STATUS[novoStatus]}.`,
			);
		}

		const agora = new Date();
		await this.banco
			.update(agendamentos)
			.set({
				status: novoStatus,
				concluidoEm: novoStatus === 'concluido' ? agora : undefined,
				atualizadoEm: agora,
			})
			.where(eq(agendamentos.id, atual.id));

		return { ...atual, status: novoStatus };
	}

	async concluir(
		idUsuario: number,
		idAgendamento: number,
	): Promise<AgendamentoEmpresa> {
		return this.alterarStatus(idUsuario, idAgendamento, 'concluido');
	}

	/** Agendamentos de todas as fichas vinculadas à conta do cliente. */
	async listarDoCliente(idUsuario: number): Promise<AgendamentoCliente[]> {
		const linhas = await this.banco
			.select({
				id: agendamentos.id,
				dataHoraInicio: agendamentos.dataHoraInicio,
				dataHoraFim: agendamentos.dataHoraFim,
				status: agendamentos.status,
				observacoes: agendamentos.observacoes,
				idOrganizacao: organizacoes.id,
				nomeFantasia: organizacoes.nomeFantasia,
				telefoneOrganizacao: organizacoes.telefone,
				endereco: organizacoes.endereco,
				idServico: servicos.id,
				nomeServico: servicos.nomeServico,
				precoCentavos: servicos.precoCentavos,
				duracaoMinutos: servicos.duracaoMinutos,
			})
			.from(agendamentos)
			.innerJoin(clientes, eq(clientes.id, agendamentos.idCliente))
			.innerJoin(servicos, eq(servicos.id, agendamentos.idServico))
			.innerJoin(organizacoes, eq(organizacoes.id, servicos.idOrganizacao))
			.where(eq(clientes.idUsuario, idUsuario))
			.orderBy(desc(agendamentos.dataHoraInicio));

		const agora = Date.now();
		return linhas.map((linha) => ({
			id: linha.id,
			dataHoraInicio: linha.dataHoraInicio,
			dataHoraFim: linha.dataHoraFim,
			status: linha.status,
			observacoes: linha.observacoes,
			podeCancelar:
				STATUS_ATIVOS.includes(linha.status) &&
				linha.dataHoraInicio.getTime() - agora >= ANTECEDENCIA_MINIMA_CLIENTE_MS,
			organizacao: {
				id: linha.idOrganizacao,
				nomeFantasia: linha.nomeFantasia,
				telefone: linha.telefoneOrganizacao,
				endereco: linha.endereco,
			},
			servico: {
				id: linha.idServico,
				nome: linha.nomeServico,
				precoCentavos: linha.precoCentavos,
				duracaoMinutos: linha.duracaoMinutos,
			},
		}));
	}

	async cancelarPeloCliente(
		idUsuario: number,
		idAgendamento: number,
	): Promise<AgendamentoCliente> {
		const [agendamento] = await this.banco
			.select({
				id: agendamentos.id,
				status: agendamentos.status,
				dataHoraInicio: agendamentos.dataHoraInicio,
			})
			.from(agendamentos)
			.innerJoin(clientes, eq(clientes.id, agendamentos.idCliente))
			.where(
				and(eq(agendamentos.id, idAgendamento), eq(clientes.idUsuario, idUsuario)),
			)
			.limit(1);

		// Agendamento de outra pessoa responde como inexistente.
		if (!agendamento) {
			throw new NotFoundException('Agendamento não encontrado.');
		}

		if (!STATUS_ATIVOS.includes(agendamento.status)) {
			throw new UnprocessableEntityException(
				`Este agendamento já está ${ROTULO_STATUS[agendamento.status]}.`,
			);
		}

		if (agendamento.dataHoraInicio.getTime() - Date.now() < ANTECEDENCIA_MINIMA_CLIENTE_MS) {
			throw new UnprocessableEntityException(MENSAGEM_ANTECEDENCIA);
		}

		await this.banco
			.update(agendamentos)
			.set({ status: 'cancelado', atualizadoEm: new Date() })
			.where(eq(agendamentos.id, agendamento.id));

		const atualizado = (await this.listarDoCliente(idUsuario)).find(
			(item) => item.id === agendamento.id,
		);
		if (!atualizado) {
			throw new NotFoundException('Agendamento não encontrado.');
		}
		return atualizado;
	}

	private async calcularHorarios(
		executor: ExecutorBanco,
		organizacao: Organizacao,
		servico: Servico,
		data: string,
		inicioMinimo: Date,
	): Promise<Date[]> {
		const dia = intervaloDoDia(data);

		const [grade, bloqueios, ocupados] = await Promise.all([
			executor
				.select()
				.from(configuracoesAgenda)
				.where(
					and(
						eq(configuracoesAgenda.idOrganizacao, organizacao.id),
						eq(configuracoesAgenda.diaSemana, diaSemanaDe(data)),
					),
				)
				.limit(1),
			executor
				.select({
					inicio: bloqueiosAgenda.dataHoraInicio,
					fim: bloqueiosAgenda.dataHoraFim,
				})
				.from(bloqueiosAgenda)
				.where(
					and(
						eq(bloqueiosAgenda.idOrganizacao, organizacao.id),
						lt(bloqueiosAgenda.dataHoraInicio, dia.fim),
						gt(bloqueiosAgenda.dataHoraFim, dia.inicio),
					),
				),
			executor
				.select({
					inicio: agendamentos.dataHoraInicio,
					fim: agendamentos.dataHoraFim,
				})
				.from(agendamentos)
				.innerJoin(servicos, eq(servicos.id, agendamentos.idServico))
				.where(
					and(
						eq(servicos.idOrganizacao, organizacao.id),
						inArray(agendamentos.status, STATUS_ATIVOS),
						lt(agendamentos.dataHoraInicio, dia.fim),
						gt(agendamentos.dataHoraFim, dia.inicio),
					),
				),
		]);

		return gerarHorariosLivres({
			data,
			dia: grade[0],
			duracaoServicoMinutos: servico.duracaoMinutos,
			passoMinutos: organizacao.duracaoPadraoMinutos,
			capacidade: organizacao.capacidadeSimultanea,
			bloqueios,
			ocupados,
			inicioMinimo,
		});
	}

	/**
	 * O horário pedido precisa ser um dos horários livres calculados agora,
	 * dentro da trava da organização (evita duas reservas na mesma vaga).
	 */
	private async garantirHorarioLivre(
		executor: ExecutorBanco,
		organizacao: Organizacao,
		servico: Servico,
		inicio: Date,
		inicioMinimo: Date,
	): Promise<void> {
		if (inicio < inicioMinimo) {
			throw new UnprocessableEntityException(
				'Escolha um horário no futuro.',
			);
		}

		const livres = await this.calcularHorarios(
			executor,
			organizacao,
			servico,
			dataLocalDe(inicio),
			inicioMinimo,
		);

		if (!livres.some((horario) => horario.getTime() === inicio.getTime())) {
			throw new ConflictException(MENSAGEM_HORARIO_OCUPADO);
		}
	}

	/** Serializa as reservas de uma mesma organização até o fim da transação. */
	private async travarAgenda(executor: ExecutorBanco, idOrganizacao: number) {
		await executor.execute(sql`select pg_advisory_xact_lock(${idOrganizacao})`);
	}

	private async buscarServicoAtivo(
		executor: ExecutorBanco,
		idServico: number,
		idOrganizacao?: number,
	): Promise<{ servico: Servico; organizacao: Organizacao }> {
		const [linha] = await executor
			.select({ servico: servicos, organizacao: organizacoes })
			.from(servicos)
			.innerJoin(organizacoes, eq(organizacoes.id, servicos.idOrganizacao))
			.where(
				and(
					eq(servicos.id, idServico),
					eq(servicos.ativo, true),
					idOrganizacao ? eq(servicos.idOrganizacao, idOrganizacao) : undefined,
				),
			)
			.limit(1);

		if (!linha) {
			throw new NotFoundException('Serviço não encontrado ou indisponível.');
		}

		return linha;
	}

	private async inserir(
		executor: ExecutorBanco,
		dados: {
			idCliente: number;
			servico: Servico;
			dataHoraInicio: Date;
			status: StatusAgendamento;
			observacoes: string | null;
		},
	): Promise<number> {
		const [criado] = await executor
			.insert(agendamentos)
			.values({
				idCliente: dados.idCliente,
				idServico: dados.servico.id,
				dataHoraInicio: dados.dataHoraInicio,
				dataHoraFim: new Date(
					dados.dataHoraInicio.getTime() + dados.servico.duracaoMinutos * 60 * 1000,
				),
				status: dados.status,
				observacoes: dados.observacoes,
			})
			.returning({ id: agendamentos.id });

		return criado.id;
	}

	private consultaEmpresa() {
		return this.banco
			.select({
				id: agendamentos.id,
				dataHoraInicio: agendamentos.dataHoraInicio,
				dataHoraFim: agendamentos.dataHoraFim,
				status: agendamentos.status,
				observacoes: agendamentos.observacoes,
				idCliente: clientes.id,
				nomeCliente: clientes.nome,
				telefoneCliente: clientes.telefone,
				idUsuarioCliente: clientes.idUsuario,
				idServico: servicos.id,
				nomeServico: servicos.nomeServico,
				precoCentavos: servicos.precoCentavos,
			})
			.from(agendamentos)
			.innerJoin(clientes, eq(clientes.id, agendamentos.idCliente))
			.innerJoin(servicos, eq(servicos.id, agendamentos.idServico))
			.$dynamic();
	}

	private async buscarDaEmpresa(
		idOrganizacao: number,
		idAgendamento: number,
	): Promise<AgendamentoEmpresa> {
		const [linha] = await this.consultaEmpresa()
			.where(
				and(
					eq(agendamentos.id, idAgendamento),
					eq(servicos.idOrganizacao, idOrganizacao),
				),
			)
			.limit(1);

		if (!linha) {
			throw new NotFoundException('Agendamento não encontrado.');
		}

		return this.paraEmpresa(linha);
	}

	private paraEmpresa(linha: {
		id: number;
		dataHoraInicio: Date;
		dataHoraFim: Date;
		status: StatusAgendamento;
		observacoes: string | null;
		idCliente: number;
		nomeCliente: string;
		telefoneCliente: string;
		idUsuarioCliente: number | null;
		idServico: number;
		nomeServico: string;
		precoCentavos: number;
	}): AgendamentoEmpresa {
		return {
			id: linha.id,
			dataHoraInicio: linha.dataHoraInicio,
			dataHoraFim: linha.dataHoraFim,
			status: linha.status,
			observacoes: linha.observacoes,
			cliente: {
				id: linha.idCliente,
				nome: linha.nomeCliente,
				telefone: linha.telefoneCliente,
				possuiConta: linha.idUsuarioCliente !== null,
			},
			servico: {
				id: linha.idServico,
				nome: linha.nomeServico,
				precoCentavos: linha.precoCentavos,
			},
		};
	}
}

const ROTULO_STATUS: Record<StatusAgendamento, string> = {
	pendente: 'pendente',
	confirmado: 'confirmado',
	cancelado: 'cancelado',
	concluido: 'concluído',
};
