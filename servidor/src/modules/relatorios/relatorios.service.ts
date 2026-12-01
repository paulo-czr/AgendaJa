import {
	Inject,
	Injectable,
	NotFoundException,
	UnprocessableEntityException,
} from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import {
	BANCO_DADOS,
	type BancoDados,
} from '../../database/banco-dados.module';
import { agendamentos } from '../../database/schemas/agendamentos.schema';
import { clientes } from '../../database/schemas/clientes.schema';
import { relatorios } from '../../database/schemas/relatorios.schema';
import { servicos } from '../../database/schemas/servicos.schema';
import { usuarios } from '../../database/schemas/usuarios.schema';
import { OrganizacoesServico } from '../organizacoes/organizacoes.service';
import type { CriarRelatorioDto } from './dtos/criar-relatorio.dto';

@Injectable()
export class RelatoriosServico {
	constructor(
		@Inject(BANCO_DADOS) private readonly banco: BancoDados,
		private readonly organizacoes: OrganizacoesServico,
	) {}

	async criar(idUsuario: number, dados: CriarRelatorioDto) {
		const organizacao = await this.organizacoes.buscarPorUsuario(idUsuario);

		const [registro] = await this.banco
			.select({
				idAgendamento: agendamentos.id,
				status: agendamentos.status,
				idServico: agendamentos.idServico,
				idUsuarioCliente: clientes.idUsuario,
			})
			.from(agendamentos)
			.innerJoin(clientes, eq(clientes.id, agendamentos.idCliente))
			.innerJoin(servicos, eq(servicos.id, agendamentos.idServico))
			.where(
				and(
					eq(agendamentos.id, dados.idAgendamento),
					eq(servicos.idOrganizacao, organizacao.id),
				),
			)
			.limit(1);

		if (!registro) {
			throw new NotFoundException('Agendamento não encontrado.');
		}

		if (registro.status === 'cancelado') {
			throw new UnprocessableEntityException(
				'Não é possível registrar relatório para um agendamento cancelado.',
			);
		}

		let nomePrestador = dados.nomePrestador?.trim();
		if (!nomePrestador) {
			const [prestador] = await this.banco
				.select({ nome: usuarios.nome })
				.from(usuarios)
				.where(eq(usuarios.id, idUsuario))
				.limit(1);
			nomePrestador = prestador?.nome ?? organizacao.nomeFantasia;
		}

		const [criado] = await this.banco
			.insert(relatorios)
			.values({
				idCliente: registro.idUsuarioCliente ?? idUsuario,
				idServico: registro.idServico,
				idUsuario,
				idAgendamento: registro.idAgendamento,
				nomePrestador,
				observacao: dados.observacao ?? null,
				descricaoRelatorio: dados.descricaoRelatorio,
			})
			.returning();

		return {
			id: criado.id,
			idAgendamento: criado.idAgendamento,
			idServico: criado.idServico,
			nomePrestador: criado.nomePrestador,
			observacao: criado.observacao,
			descricaoRelatorio: criado.descricaoRelatorio,
			criadoEm: criado.criadoEm,
		};
	}
}
