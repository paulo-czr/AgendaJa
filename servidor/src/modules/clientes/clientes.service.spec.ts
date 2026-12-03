import { ConflictException, NotFoundException } from '@nestjs/common';
import type { BancoDados } from '../../database/banco-dados.module';
import type { OrganizacoesServico } from '../organizacoes/organizacoes.service';
import { ClientesServico } from './clientes.service';
import { salvarClienteSchema } from './dtos/salvar-cliente.dto';

function consultaComResultado(resultado: unknown[]) {
	const limit = jest.fn().mockResolvedValue(resultado);
	const where = jest.fn().mockReturnValue({ limit });
	const from = jest.fn().mockReturnValue({ where });
	return { from };
}

const fichaAtiva = {
	id: 5,
	idOrganizacao: 1,
	idUsuario: null,
	nome: 'Ana Beatriz',
	telefone: '81999123456',
	email: null,
	observacoes: null,
	criadoEm: new Date(),
	atualizadoEm: new Date(),
	excluidoEm: null,
};

describe('serviço de clientes', () => {
	let selecionar: jest.Mock;
	let inserir: jest.Mock;
	let atualizar: jest.Mock;
	let servico: ClientesServico;

	beforeEach(() => {
		selecionar = jest.fn();
		inserir = jest.fn();
		atualizar = jest.fn();
		const banco = {
			select: selecionar,
			insert: inserir,
			update: atualizar,
		} as unknown as BancoDados;
		const organizacoes = {
			buscarPorUsuario: jest.fn().mockResolvedValue({ id: 1 }),
		} as unknown as OrganizacoesServico;
		servico = new ClientesServico(banco, organizacoes);
	});

	it('normaliza telefone e e-mail no cadastro', () => {
		const dados = salvarClienteSchema.parse({
			nome: '  Lucas Ferreira ',
			telefone: '(81) 99945-6789',
			email: 'Lucas@Email.com',
		});

		expect(dados).toEqual({
			nome: 'Lucas Ferreira',
			telefone: '81999456789',
			email: 'lucas@email.com',
			observacoes: null,
		});
		expect(
			salvarClienteSchema.safeParse({ nome: 'Lu', telefone: '9999-0000' }).success,
		).toBe(false);
	});

	it('recusa telefone já cadastrado em outra ficha ativa', async () => {
		selecionar.mockReturnValueOnce(consultaComResultado([{ id: 7 }]));

		await expect(
			servico.criar(1, {
				nome: 'Lucas',
				telefone: '81999123456',
				email: null,
				observacoes: null,
			}),
		).rejects.toBeInstanceOf(ConflictException);
		expect(inserir).not.toHaveBeenCalled();
	});

	it('responde 404 para ficha de outra empresa ou excluída', async () => {
		selecionar.mockReturnValueOnce(consultaComResultado([]));

		await expect(servico.excluir(1, 99)).rejects.toBeInstanceOf(NotFoundException);
	});

	it('não exclui cliente com agendamento futuro ativo', async () => {
		selecionar
			.mockReturnValueOnce(consultaComResultado([fichaAtiva]))
			.mockReturnValueOnce(consultaComResultado([{ id: 30 }]));

		await expect(servico.excluir(1, fichaAtiva.id)).rejects.toBeInstanceOf(
			ConflictException,
		);
		expect(atualizar).not.toHaveBeenCalled();
	});

	it('exclui logicamente quando não há agendamento futuro', async () => {
		selecionar
			.mockReturnValueOnce(consultaComResultado([fichaAtiva]))
			.mockReturnValueOnce(consultaComResultado([]));
		const where = jest.fn().mockResolvedValue(undefined);
		const set = jest.fn().mockReturnValue({ where });
		atualizar.mockReturnValue({ set });

		await servico.excluir(1, fichaAtiva.id);

		expect(set).toHaveBeenCalledWith(
			expect.objectContaining({ excluidoEm: expect.any(Date) }),
		);
	});

	it('vincula ficha existente sem conta quando o e-mail verificado coincide', async () => {
		const fichaComMesmoEmail = {
			...fichaAtiva,
			id: 12,
			email: 'cliente@verificado.com',
		};
		selecionar
			.mockReturnValueOnce(consultaComResultado([]))
			.mockReturnValueOnce(consultaComResultado([fichaComMesmoEmail]));

		const returning = jest
			.fn()
			.mockResolvedValue([{ ...fichaComMesmoEmail, idUsuario: 77 }]);
		const where = jest.fn().mockReturnValue({ returning });
		const set = jest.fn().mockReturnValue({ where });
		atualizar.mockReturnValue({ set });

		const executor = {
			select: selecionar,
			insert: inserir,
			update: atualizar,
		} as unknown as BancoDados;

		const resultado = await servico.obterOuCriarParaUsuario(executor, 1, {
			id: 77,
			nome: 'Ana Beatriz',
			email: 'Cliente@Verificado.com',
			telefone: '(81) 99912-3456',
		});

		expect(resultado.idUsuario).toBe(77);
		expect(set).toHaveBeenCalledWith(
			expect.objectContaining({ idUsuario: 77 }),
		);
		expect(inserir).not.toHaveBeenCalled();
	});

	it('não sequestra ficha existente quando apenas o telefone não verificado coincide (cria nova ficha)', async () => {
		selecionar
			.mockReturnValueOnce(consultaComResultado([]))
			.mockReturnValueOnce(consultaComResultado([]));

		const novaFicha = {
			...fichaAtiva,
			id: 99,
			idUsuario: 88,
			nome: 'Outro Usuário',
			email: 'atacante@exemplo.com',
		};
		const returning = jest.fn().mockResolvedValue([novaFicha]);
		const values = jest.fn().mockReturnValue({ returning });
		inserir.mockReturnValue({ values });

		const executor = {
			select: selecionar,
			insert: inserir,
			update: atualizar,
		} as unknown as BancoDados;

		const resultado = await servico.obterOuCriarParaUsuario(executor, 1, {
			id: 88,
			nome: 'Outro Usuário',
			email: 'atacante@exemplo.com',
			telefone: fichaAtiva.telefone,
		});

		expect(atualizar).not.toHaveBeenCalled();
		expect(inserir).toHaveBeenCalledTimes(1);
		expect(resultado.id).toBe(99);
		expect(resultado.idUsuario).toBe(88);
	});
});
