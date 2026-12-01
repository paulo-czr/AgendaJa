import {
	ConflictException,
	Inject,
	Injectable,
	NotFoundException,
} from '@nestjs/common';
import { and, asc, desc, eq, gte, inArray, isNull, ne, or, sql } from 'drizzle-orm';
import {
	BANCO_DADOS,
	type BancoDados,
} from '../../database/banco-dados.module';
import { agendamentos } from '../../database/schemas/agendamentos.schema';
import { clientes, type Cliente } from '../../database/schemas/clientes.schema';
import { servicos } from '../../database/schemas/servicos.schema';
import { OrganizacoesServico } from '../organizacoes/organizacoes.service';
import type {
	AtualizarClienteDto,
	SalvarClienteDto,
} from './dtos/salvar-cliente.dto';

/** Banco ou transação em andamento (para reaproveitar a mesma conexão). */
export type ExecutorBanco =
	| BancoDados
	| Parameters<Parameters<BancoDados['transaction']>[0]>[0];

type StatusAgendamento = 'pendente' | 'confirmado' | 'cancelado' | 'concluido';

export interface ClienteResumo {
	id: number;
	nome: string;
	telefone: string;
	email: string | null;
	observacoes: string | null;
	possuiConta: boolean;
	criadoEm: Date;
	totalAgendamentos: number;
	ultimoAtendimento: Date | null;
	proximoAgendamento: Date | null;
}

export interface AgendamentoHistorico {
	id: number;
	dataHoraInicio: Date;
	dataHoraFim: Date;
	status: StatusAgendamento;
	observacoes: string | null;
	servico: { id: number; nome: string };
}

export interface FichaCliente extends ClienteResumo {
	clienteDesde: Date | null;
	concluidos: number;
	cancelados: number;
	historico: AgendamentoHistorico[];
}

export interface DadosContaCliente {
	id: number;
	nome: string;
	email: string;
	telefone: string;
}

interface IndicadoresCliente {
	totalAgendamentos: number;
	ultimoAtendimento: Date | null;
	proximoAgendamento: Date | null;
	clienteDesde: Date | null;
	concluidos: number;
	cancelados: number;
}

const INDICADORES_VAZIOS: IndicadoresCliente = {
	totalAgendamentos: 0,
	ultimoAtendimento: null,
	proximoAgendamento: null,
	clienteDesde: null,
	concluidos: 0,
	cancelados: 0,
};

@Injectable()
export class ClientesServico {
	constructor(
		@Inject(BANCO_DADOS) private readonly banco: BancoDados,
		private readonly organizacoes: OrganizacoesServico,
	) {}

	async listar(idUsuario: number): Promise<ClienteResumo[]> {
		const { id: idOrganizacao } =
			await this.organizacoes.buscarPorUsuario(idUsuario);
		const fichas = await this.banco
			.select()
			.from(clientes)
			.where(
				and(
					eq(clientes.idOrganizacao, idOrganizacao),
					isNull(clientes.excluidoEm),
				),
			)
			.orderBy(asc(clientes.nome));

		const indicadores = await this.calcularIndicadores(
			fichas.map((ficha) => ficha.id),
		);

		return fichas.map((ficha) =>
			this.paraResumo(ficha, indicadores.get(ficha.id) ?? INDICADORES_VAZIOS),
		);
	}

	async buscarFicha(idUsuario: number, idCliente: number): Promise<FichaCliente> {
		const ficha = await this.buscarDaOrganizacao(idUsuario, idCliente);
		const indicadores =
			(await this.calcularIndicadores([ficha.id])).get(ficha.id) ??
			INDICADORES_VAZIOS;

		const historico = await this.banco
			.select({
				id: agendamentos.id,
				dataHoraInicio: agendamentos.dataHoraInicio,
				dataHoraFim: agendamentos.dataHoraFim,
				status: agendamentos.status,
				observacoes: agendamentos.observacoes,
				idServico: servicos.id,
				nomeServico: servicos.nomeServico,
			})
			.from(agendamentos)
			.innerJoin(servicos, eq(servicos.id, agendamentos.idServico))
			.where(eq(agendamentos.idCliente, ficha.id))
			.orderBy(desc(agendamentos.dataHoraInicio))
			.limit(100);

		return {
			...this.paraResumo(ficha, indicadores),
			clienteDesde: indicadores.clienteDesde,
			concluidos: indicadores.concluidos,
			cancelados: indicadores.cancelados,
			historico: historico.map((item) => ({
				id: item.id,
				dataHoraInicio: item.dataHoraInicio,
				dataHoraFim: item.dataHoraFim,
				status: item.status,
				observacoes: item.observacoes,
				servico: { id: item.idServico, nome: item.nomeServico },
			})),
		};
	}

	async criar(idUsuario: number, dados: SalvarClienteDto): Promise<ClienteResumo> {
		const { id: idOrganizacao } =
			await this.organizacoes.buscarPorUsuario(idUsuario);
		await this.garantirTelefoneDisponivel(idOrganizacao, dados.telefone);

		const [criado] = await this.banco
			.insert(clientes)
			.values({ idOrganizacao, ...dados })
			.returning();

		return this.paraResumo(criado, INDICADORES_VAZIOS);
	}

	async atualizar(
		idUsuario: number,
		idCliente: number,
		dados: AtualizarClienteDto,
	): Promise<ClienteResumo> {
		const ficha = await this.buscarDaOrganizacao(idUsuario, idCliente);

		if (dados.telefone && dados.telefone !== ficha.telefone) {
			await this.garantirTelefoneDisponivel(
				ficha.idOrganizacao,
				dados.telefone,
				ficha.id,
			);
		}

		const [atualizado] = await this.banco
			.update(clientes)
			.set({ ...dados, atualizadoEm: new Date() })
			.where(eq(clientes.id, ficha.id))
			.returning();

		const indicadores =
			(await this.calcularIndicadores([ficha.id])).get(ficha.id) ??
			INDICADORES_VAZIOS;

		return this.paraResumo(atualizado, indicadores);
	}

	/** Exclusão lógica; bloqueada enquanto houver agendamento futuro ativo. */
	async excluir(idUsuario: number, idCliente: number): Promise<{ mensagem: string }> {
		const ficha = await this.buscarDaOrganizacao(idUsuario, idCliente);

		const [futuro] = await this.banco
			.select({ id: agendamentos.id })
			.from(agendamentos)
			.where(
				and(
					eq(agendamentos.idCliente, ficha.id),
					inArray(agendamentos.status, ['pendente', 'confirmado']),
					gte(agendamentos.dataHoraFim, new Date()),
				),
			)
			.limit(1);

		if (futuro) {
			throw new ConflictException(
				'Este cliente tem agendamentos futuros. Cancele-os antes de excluir o cliente.',
			);
		}

		await this.banco
			.update(clientes)
			.set({ excluidoEm: new Date(), atualizadoEm: new Date() })
			.where(eq(clientes.id, ficha.id));

		return { mensagem: 'Cliente excluído.' };
	}

	/**
	 * Ficha usada quando o próprio cliente agenda (RF07 da spec 006):
	 * 1) ficha já vinculada à conta (reativada se estava excluída);
	 * 2) ficha sem vínculo com o mesmo e-mail ou telefone, que passa a ser vinculada;
	 * 3) nova ficha com os dados da conta.
	 */
	async obterOuCriarParaUsuario(
		executor: ExecutorBanco,
		idOrganizacao: number,
		conta: DadosContaCliente,
	): Promise<Cliente> {
		const [vinculada] = await executor
			.select()
			.from(clientes)
			.where(
				and(
					eq(clientes.idOrganizacao, idOrganizacao),
					eq(clientes.idUsuario, conta.id),
				),
			)
			.limit(1);

		if (vinculada) {
			if (!vinculada.excluidoEm) {
				return vinculada;
			}

			const [reativada] = await executor
				.update(clientes)
				.set({ excluidoEm: null, atualizadoEm: new Date() })
				.where(eq(clientes.id, vinculada.id))
				.returning();
			return reativada;
		}

		const email = conta.email.toLowerCase();
		const telefone = conta.telefone.replace(/\D/g, '');
		const [semVinculo] = await executor
			.select()
			.from(clientes)
			.where(
				and(
					eq(clientes.idOrganizacao, idOrganizacao),
					isNull(clientes.idUsuario),
					isNull(clientes.excluidoEm),
					or(eq(clientes.email, email), eq(clientes.telefone, telefone)),
				),
			)
			// Coincidência por e-mail (verificado na conta) tem prioridade sobre telefone.
			.orderBy(sql`case when ${clientes.email} = ${email} then 0 else 1 end`)
			.limit(1);

		if (semVinculo) {
			const [vinculadaAgora] = await executor
				.update(clientes)
				.set({ idUsuario: conta.id, atualizadoEm: new Date() })
				.where(eq(clientes.id, semVinculo.id))
				.returning();
			return vinculadaAgora;
		}

		const [nova] = await executor
			.insert(clientes)
			.values({
				idOrganizacao,
				idUsuario: conta.id,
				nome: conta.nome,
				telefone,
				email,
			})
			.returning();
		return nova;
	}

	/** Ficha ativa da organização do prestador; caso contrário, 404. */
	async buscarDaOrganizacao(idUsuario: number, idCliente: number): Promise<Cliente> {
		const { id: idOrganizacao } =
			await this.organizacoes.buscarPorUsuario(idUsuario);
		const [ficha] = await this.banco
			.select()
			.from(clientes)
			.where(
				and(
					eq(clientes.id, idCliente),
					eq(clientes.idOrganizacao, idOrganizacao),
					isNull(clientes.excluidoEm),
				),
			)
			.limit(1);

		if (!ficha) {
			throw new NotFoundException('Cliente não encontrado.');
		}

		return ficha;
	}

	private async garantirTelefoneDisponivel(
		idOrganizacao: number,
		telefone: string,
		idIgnorado?: number,
	): Promise<void> {
		const [existente] = await this.banco
			.select({ id: clientes.id })
			.from(clientes)
			.where(
				and(
					eq(clientes.idOrganizacao, idOrganizacao),
					eq(clientes.telefone, telefone),
					isNull(clientes.excluidoEm),
					idIgnorado ? ne(clientes.id, idIgnorado) : undefined,
				),
			)
			.limit(1);

		if (existente) {
			throw new ConflictException('Já existe um cliente cadastrado com este telefone.');
		}
	}

	private async calcularIndicadores(
		idsClientes: number[],
	): Promise<Map<number, IndicadoresCliente>> {
		if (idsClientes.length === 0) {
			return new Map();
		}

		const agora = new Date();
		const linhas = await this.banco
			.select({
				idCliente: agendamentos.idCliente,
				total: sql<number>`count(*)::int`,
				concluidos: sql<number>`count(*) filter (where ${agendamentos.status} = 'concluido')::int`,
				cancelados: sql<number>`count(*) filter (where ${agendamentos.status} = 'cancelado')::int`,
				clienteDesde: sql<string | null>`min(${agendamentos.dataHoraInicio})`,
				ultimo: sql<string | null>`max(${agendamentos.dataHoraInicio}) filter (where ${agendamentos.dataHoraInicio} < ${agora} and ${agendamentos.status} <> 'cancelado')`,
				proximo: sql<string | null>`min(${agendamentos.dataHoraInicio}) filter (where ${agendamentos.dataHoraInicio} >= ${agora} and ${agendamentos.status} in ('pendente', 'confirmado'))`,
			})
			.from(agendamentos)
			.where(inArray(agendamentos.idCliente, idsClientes))
			.groupBy(agendamentos.idCliente);

		const paraData = (valor: string | null) => (valor ? new Date(valor) : null);

		return new Map(
			linhas.map((linha) => [
				linha.idCliente,
				{
					totalAgendamentos: linha.total,
					concluidos: linha.concluidos,
					cancelados: linha.cancelados,
					clienteDesde: paraData(linha.clienteDesde),
					ultimoAtendimento: paraData(linha.ultimo),
					proximoAgendamento: paraData(linha.proximo),
				},
			]),
		);
	}

	private paraResumo(ficha: Cliente, indicadores: IndicadoresCliente): ClienteResumo {
		return {
			id: ficha.id,
			nome: ficha.nome,
			telefone: ficha.telefone,
			email: ficha.email,
			observacoes: ficha.observacoes,
			possuiConta: ficha.idUsuario !== null,
			criadoEm: ficha.criadoEm,
			totalAgendamentos: indicadores.totalAgendamentos,
			ultimoAtendimento: indicadores.ultimoAtendimento,
			proximoAgendamento: indicadores.proximoAgendamento,
		};
	}
}
