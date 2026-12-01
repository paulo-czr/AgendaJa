import { NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import type { BancoDados } from '../../database/banco-dados.module';
import type { ClientesServico } from '../clientes/clientes.service';
import type { OrganizacoesServico } from '../organizacoes/organizacoes.service';
import { AgendamentosServico } from './agendamentos.service';

/** Consulta encadeada do Drizzle que termina em `.limit()`. */
function consultaComResultado(resultado: unknown[]) {
	const limit = jest.fn().mockResolvedValue(resultado);
	const where = jest.fn().mockReturnValue({ limit });
	const innerJoin = jest.fn().mockReturnValue({ where });
	const from = jest.fn().mockReturnValue({ innerJoin, where });
	return { from };
}

describe('serviço de agendamentos — regras do cliente', () => {
	let selecionar: jest.Mock;
	let atualizar: jest.Mock;
	let servico: AgendamentosServico;

	beforeEach(() => {
		selecionar = jest.fn();
		atualizar = jest.fn();
		const banco = { select: selecionar, update: atualizar } as unknown as BancoDados;
		servico = new AgendamentosServico(
			banco,
			{} as OrganizacoesServico,
			{} as ClientesServico,
		);
	});

	it('recusa agendar com menos de 2 horas de antecedência', async () => {
		await expect(
			servico.agendarPeloCliente(1, {
				idServico: 1,
				dataHoraInicio: new Date(Date.now() + 60 * 60 * 1000),
				observacoes: null,
			}),
		).rejects.toBeInstanceOf(UnprocessableEntityException);
		expect(selecionar).not.toHaveBeenCalled();
	});

	it('recusa cancelar com menos de 2 horas de antecedência', async () => {
		selecionar.mockReturnValue(
			consultaComResultado([
				{
					id: 9,
					status: 'confirmado',
					dataHoraInicio: new Date(Date.now() + 90 * 60 * 1000),
				},
			]),
		);

		await expect(servico.cancelarPeloCliente(1, 9)).rejects.toBeInstanceOf(
			UnprocessableEntityException,
		);
		expect(atualizar).not.toHaveBeenCalled();
	});

	it('não deixa um cliente cancelar o agendamento de outra pessoa', async () => {
		// A consulta filtra pela conta logada: agendamento alheio não aparece.
		selecionar.mockReturnValue(consultaComResultado([]));

		await expect(servico.cancelarPeloCliente(1, 9)).rejects.toBeInstanceOf(
			NotFoundException,
		);
		expect(atualizar).not.toHaveBeenCalled();
	});

	it('não cancela de novo um agendamento já cancelado', async () => {
		selecionar.mockReturnValue(
			consultaComResultado([
				{
					id: 9,
					status: 'cancelado',
					dataHoraInicio: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
				},
			]),
		);

		await expect(servico.cancelarPeloCliente(1, 9)).rejects.toBeInstanceOf(
			UnprocessableEntityException,
		);
	});
});
