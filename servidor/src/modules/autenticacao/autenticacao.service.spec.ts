import {
	ConflictException,
	ForbiddenException,
	BadRequestException,
	ServiceUnavailableException,
	UnauthorizedException,
} from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { JwtService } from '@nestjs/jwt';
import bcrypt = require('bcrypt');
import type { BancoDados } from '../../database/banco-dados.module';
import type { EmailServico } from '../../common/servicos/email/email.service';
import { AutenticacaoServico } from './autenticacao.service';
import { cadastrarSchema } from './dtos/cadastrar.dto';

function criarConsulta(resultado: unknown[]) {
	const limit = jest.fn().mockResolvedValue(resultado);
	const where = jest.fn().mockReturnValue({ limit });
	const from = jest.fn().mockReturnValue({ where });

	return { from, where, limit };
}

describe('serviço de autenticação', () => {
	let servico: AutenticacaoServico;
	let selecionar: jest.Mock;
	let inserir: jest.Mock;
	let valoresInsercao: jest.Mock;
	let jwt: Pick<JwtService, 'signAsync' | 'verifyAsync'>;

	beforeEach(() => {
		selecionar = jest.fn();
		inserir = jest.fn();
		valoresInsercao = jest.fn().mockResolvedValue([]);
		inserir.mockReturnValue({ values: valoresInsercao });
		jwt = {
			signAsync: jest
				.fn()
				.mockResolvedValueOnce('atualizacao')
				.mockResolvedValueOnce('acesso'),
			verifyAsync: jest.fn(),
		};

		const banco = {
			select: selecionar,
			insert: inserir,
		} as unknown as BancoDados;
		const configuracao = {
			getOrThrow: jest.fn().mockReturnValue('segredo-de-teste-com-mais-de-32-caracteres'),
		} as unknown as ConfigService;
		const email = {
			enviarVerificacao: jest.fn(),
			enviarRecuperacao: jest.fn(),
		} as unknown as EmailServico;

		servico = new AutenticacaoServico(
			banco,
			jwt as JwtService,
			configuracao,
			email,
		);
	});

	afterEach(() => {
		jest.restoreAllMocks();
	});

	it('rejeita cadastro com e-mail já existente', async () => {
		selecionar.mockReturnValue(criarConsulta([{ id: 1 }]));

		await expect(
			servico.cadastrar(
				cadastrarSchema.parse({
					nome: 'Pessoa Cliente',
					email: 'pessoa@example.com',
					senha: 'senha-segura-123',
					telefone: '11999999999',
					role: 'cliente',
				}),
			),
		).rejects.toBeInstanceOf(ConflictException);
	});

	it('bloqueia login de conta ainda não verificada', async () => {
		selecionar.mockReturnValue(
			criarConsulta([
				{
					id: 1,
					nome: 'Pessoa Cliente',
					email: 'pessoa@example.com',
					senhaHash: 'hash',
					telefone: '11999999999',
					role: 'cliente',
					emailVerificado: false,
				},
			]),
		);
		jest.spyOn(bcrypt, 'compare').mockImplementation(() => Promise.resolve(true));

		await expect(
			servico.entrar({ email: 'pessoa@example.com', senha: 'senha-segura' }),
		).rejects.toBeInstanceOf(ForbiddenException);
	});

	it('cria sessão para credenciais válidas sem retornar o hash da senha (incluindo estudante.ifto.edu.br)', async () => {
		selecionar.mockReturnValue(
			criarConsulta([
				{
					id: 1,
					nome: 'Pessoa Cliente',
					email: 'pessoa@estudante.ifto.edu.br',
					senhaHash: 'hash',
					telefone: '11999999999',
					role: 'cliente',
					emailVerificado: true,
				},
			]),
		);
		jest.spyOn(bcrypt, 'compare').mockImplementation(() => Promise.resolve(true));

		const sessao = await servico.entrar({
			email: 'pessoa@estudante.ifto.edu.br',
			senha: 'senha-segura',
		});

		expect(sessao.usuario).toEqual({
			id: 1,
			nome: 'Pessoa Cliente',
			email: 'pessoa@estudante.ifto.edu.br',
			telefone: '11999999999',
			role: 'cliente',
		});
		expect(sessao.tokenAcesso).toBe('acesso');
		expect(sessao.tokenAtualizacao).toBe('atualizacao');
		expect(valoresInsercao).toHaveBeenCalledWith(
			expect.objectContaining({ tipo: 'refresh_token' }),
		);
	});

	it('rejeita token de recuperação expirado', async () => {
		const consultaTokenExpirado = criarConsulta([
			{
				id: 1,
				idUsuario: 1,
				expiraEm: new Date(Date.now() - 1_000),
			},
		]);
		const transacao = {
			select: jest.fn().mockReturnValue(consultaTokenExpirado),
		};
		const banco = {
			transaction: jest.fn(
				(operacao: (transacao: unknown) => Promise<unknown>) =>
					operacao(transacao),
			),
		} as unknown as BancoDados;
		const configuracao = {
			getOrThrow: jest.fn().mockReturnValue('segredo-de-teste-com-mais-de-32-caracteres'),
		} as unknown as ConfigService;
		const email = {
			enviarVerificacao: jest.fn(),
			enviarRecuperacao: jest.fn(),
		} as unknown as EmailServico;
		servico = new AutenticacaoServico(
			banco,
			jwt as JwtService,
			configuracao,
			email,
		);
		await expect(
			servico.redefinirSenha({
				token: 'a'.repeat(64),
				senha: 'senha-segura-123',
			}),
		).rejects.toBeInstanceOf(BadRequestException);
	});

	it('converte prestador sem organização vinculada para cliente e reemite sessão', async () => {
		const returning = jest.fn().mockResolvedValue([
			{
				id: 7,
				nome: 'Prestador Exemplo',
				email: 'prestador@example.com',
				telefone: '11999999999',
				role: 'cliente',
			},
		]);
		const whereUpdate = jest.fn().mockReturnValue({ returning });
		const set = jest.fn().mockReturnValue({ where: whereUpdate });
		const update = jest.fn().mockReturnValue({ set });
		const inserirTransacao = jest.fn().mockReturnValue({ values: valoresInsercao });

		const transacao = {
			update,
			insert: inserirTransacao,
		};

		const banco = {
			select: jest.fn().mockReturnValue(criarConsulta([])),
			transaction: jest.fn(
				(operacao: (tx: unknown) => Promise<unknown>) => operacao(transacao),
			),
		} as unknown as BancoDados;

		const configuracao = {
			getOrThrow: jest
				.fn()
				.mockReturnValue('segredo-de-teste-com-mais-de-32-caracteres'),
		} as unknown as ConfigService;
		const email = {
			enviarVerificacao: jest.fn(),
			enviarRecuperacao: jest.fn(),
		} as unknown as EmailServico;

		servico = new AutenticacaoServico(
			banco,
			jwt as JwtService,
			configuracao,
			email,
		);

		const sessao = await servico.converterParaCliente(7);

		expect(set).toHaveBeenCalledWith(
			expect.objectContaining({ role: 'cliente' }),
		);
		expect(sessao.usuario.role).toBe('cliente');
		expect(sessao.tokenAcesso).toBe('acesso');
		expect(sessao.tokenAtualizacao).toBe('atualizacao');
		expect(valoresInsercao).toHaveBeenCalledWith(
			expect.objectContaining({ idUsuario: 7, tipo: 'refresh_token' }),
		);
	});

	it('bloqueia conversão para cliente com ConflictException quando já existe organização', async () => {
		selecionar.mockReturnValue(criarConsulta([{ id: 42 }]));

		await expect(servico.converterParaCliente(7)).rejects.toBeInstanceOf(
			ConflictException,
		);
	});

	it('executa comparação bcrypt constante mesmo quando o e-mail não existe para mitigar enumeração por tempo', async () => {
		selecionar.mockReturnValue(criarConsulta([]));
		const espiarCompare = jest
			.spyOn(bcrypt, 'compare')
			.mockImplementation(() => Promise.resolve(false));

		await expect(
			servico.entrar({ email: 'inexistente@example.com', senha: 'qualquer' }),
		).rejects.toBeInstanceOf(UnauthorizedException);

		expect(espiarCompare).toHaveBeenCalledTimes(1);
	});

	it('rejeita buscarUsuarioAtual quando o e-mail da conta não está verificado', async () => {
		selecionar.mockReturnValue(
			criarConsulta([
				{
					id: 9,
					nome: 'Conta Pendente',
					email: 'pendente@example.com',
					senhaHash: 'hash',
					telefone: '11999999999',
					role: 'cliente',
					emailVerificado: false,
				},
			]),
		);

		await expect(
			servico.buscarUsuarioAtual({ id: 9, papel: 'cliente' }),
		).rejects.toBeInstanceOf(UnauthorizedException);
	});

	it('remove o usuário recém-criado quando o envio do e-mail de verificação falha', async () => {
		selecionar.mockReturnValue(criarConsulta([]));

		const returning = jest.fn().mockResolvedValue([
			{
				id: 99,
				nome: 'Novo Aluno',
				email: 'novo@estudante.ifto.edu.br',
				telefone: '11999999999',
				role: 'cliente',
			},
		]);
		const valuesUsuario = jest.fn().mockReturnValue({ returning });
		const valuesToken = jest.fn().mockResolvedValue([]);
		const transacao = {
			insert: jest
				.fn()
				.mockReturnValueOnce({ values: valuesUsuario })
				.mockReturnValueOnce({ values: valuesToken }),
		};
		const whereExclusao = jest.fn().mockResolvedValue([]);
		const excluir = jest.fn().mockReturnValue({ where: whereExclusao });

		const banco = {
			select: selecionar,
			transaction: jest.fn(
				(operacao: (transacao: unknown) => Promise<unknown>) =>
					operacao(transacao),
			),
			delete: excluir,
		} as unknown as BancoDados;
		const configuracao = {
			getOrThrow: jest.fn().mockReturnValue('https://agendaja.vercel.app'),
		} as unknown as ConfigService;
		const email = {
			enviarVerificacao: jest
				.fn()
				.mockRejectedValue(
					new ServiceUnavailableException(
						'Não foi possível enviar o e-mail de verificação.',
					),
				),
			enviarRecuperacao: jest.fn(),
		} as unknown as EmailServico;

		servico = new AutenticacaoServico(
			banco,
			jwt as JwtService,
			configuracao,
			email,
		);

		await expect(
			servico.cadastrar(
				cadastrarSchema.parse({
					nome: 'Novo Aluno',
					email: 'novo@estudante.ifto.edu.br',
					senha: 'senha-segura-123',
					telefone: '11999999999',
					role: 'cliente',
				}),
			),
		).rejects.toBeInstanceOf(ServiceUnavailableException);

		expect(excluir).toHaveBeenCalledTimes(1);
		expect(whereExclusao).toHaveBeenCalledTimes(1);
	});
});
