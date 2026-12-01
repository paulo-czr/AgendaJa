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

function consultaEmpresaComResultado(resultado: unknown[]) {
	const limit = jest.fn().mockResolvedValue(resultado);
	const where = jest.fn().mockReturnValue({ limit });
	const $dynamic = jest.fn().mockReturnValue({ where });
	const innerJoin2 = jest.fn().mockReturnValue({ $dynamic });
	const innerJoin1 = jest.fn().mockReturnValue({ innerJoin: innerJoin2 });
	return { from: jest.fn().mockReturnValue({ innerJoin: innerJoin1 }) };
}

describe('serviço de agendamentos — conclusão pelo prestador', () => {
	let selecionar: jest.Mock;
	let atualizar: jest.Mock;
	let setUpdate: jest.Mock;
	let buscarPorUsuario: jest.Mock;
	let servico: AgendamentosServico;

	beforeEach(() => {
		selecionar = jest.fn();
		const whereUpdate = jest.fn().mockResolvedValue([]);
		setUpdate = jest.fn().mockReturnValue({ where: whereUpdate });
		atualizar = jest.fn().mockReturnValue({ set: setUpdate });
		buscarPorUsuario = jest.fn().mockResolvedValue({ id: 10 });

		const banco = {
			select: selecionar,
			update: atualizar,
		} as unknown as BancoDados;

		servico = new AgendamentosServico(
			banco,
			{ buscarPorUsuario } as unknown as OrganizacoesServico,
			{} as ClientesServico,
		);
	});

	it('conclui agendamento a qualquer momento gravando concluidoEm e liberando a vaga', async () => {
		const inicioFuturo = new Date(Date.now() + 2 * 60 * 60 * 1000);
		const fimFuturo = new Date(inicioFuturo.getTime() + 30 * 60 * 1000);
		selecionar.mockReturnValue(
			consultaEmpresaComResultado([
				{
					id: 55,
					dataHoraInicio: inicioFuturo,
					dataHoraFim: fimFuturo,
					status: 'confirmado',
					observacoes: null,
					idCliente: 3,
					nomeCliente: 'Ana',
					telefoneCliente: '11999999999',
					idUsuarioCliente: 20,
					idServico: 7,
					nomeServico: 'Corte',
					precoCentavos: 5000,
				},
			]),
		);

		const resultado = await servico.concluir(1, 55);

		expect(resultado.status).toBe('concluido');
		expect(setUpdate).toHaveBeenCalledWith(
			expect.objectContaining({
				status: 'concluido',
				concluidoEm: expect.any(Date),
				atualizadoEm: expect.any(Date),
			}),
		);
	});

	it('recusa concluir agendamento já cancelado', async () => {
		selecionar.mockReturnValue(
			consultaEmpresaComResultado([
				{
					id: 56,
					dataHoraInicio: new Date(),
					dataHoraFim: new Date(),
					status: 'cancelado',
					observacoes: null,
					idCliente: 3,
					nomeCliente: 'Ana',
					telefoneCliente: '11999999999',
					idUsuarioCliente: null,
					idServico: 7,
					nomeServico: 'Corte',
					precoCentavos: 5000,
				},
			]),
		);

		await expect(servico.concluir(1, 56)).rejects.toBeInstanceOf(
			UnprocessableEntityException,
		);
		expect(atualizar).not.toHaveBeenCalled();
	});

	it('bloqueia conclusão de agendamento de outra organização', async () => {
		selecionar.mockReturnValue(consultaEmpresaComResultado([]));

		await expect(servico.concluir(1, 999)).rejects.toBeInstanceOf(
			NotFoundException,
		);
		expect(atualizar).not.toHaveBeenCalled();
	});
});
