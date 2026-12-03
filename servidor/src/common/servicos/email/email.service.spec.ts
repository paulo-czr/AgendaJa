import { Logger, ServiceUnavailableException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { render } from '@react-email/render';
import { createElement } from 'react';
import { validarConfiguracao } from '../../../config/configuracao.schema';
import { EmailServico } from './email.service';
import { RecuperacaoSenha } from './templates/recuperacao-senha';
import { VerificacaoEmail } from './templates/verificacao-email';

describe('serviço e templates de e-mail', () => {
	let fetchMock: jest.SpyInstance;
	let configuracaoMock: ConfigService;

	beforeEach(() => {
		fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValue(
			new Response(JSON.stringify({ messageId: 'id-teste' }), {
				status: 201,
				headers: { 'content-type': 'application/json' },
			}),
		);

		jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

		const valoresConfiguracao: Record<string, unknown> = {
			BREVO_API_KEY: 'xkeysib-teste',
			EMAIL_REMETENTE: 'AgendaJá <sistema@estudante.ifto.edu.br>',
		};

		configuracaoMock = {
			getOrThrow: jest.fn((chave: string) => valoresConfiguracao[chave]),
			get: jest.fn((chave: string) => valoresConfiguracao[chave]),
		} as unknown as ConfigService;
	});

	afterEach(() => {
		jest.restoreAllMocks();
	});

	it('renderiza a verificação de e-mail para HTML sem erro de dispatcher', async () => {
		const html = await render(
			createElement(VerificacaoEmail, {
				nomeUsuario: 'Pessoa Cliente',
				linkVerificacao: 'https://agendaja.example/verificar-email?token=abc',
			}),
		);

		expect(html).toContain('Pessoa Cliente');
		expect(html).toContain('Verificar meu e-mail');
		expect(html).toContain('https://agendaja.example/verificar-email?token=abc');
	});

	it('renderiza a recuperação de senha para HTML', async () => {
		const html = await render(
			createElement(RecuperacaoSenha, {
				nomeUsuario: 'Pessoa Cliente',
				linkRecuperacao: 'https://agendaja.example/recuperar-senha?token=xyz',
			}),
		);

		expect(html).toContain('Pessoa Cliente');
		expect(html).toContain('Redefinir minha senha');
		expect(html).toContain('https://agendaja.example/recuperar-senha?token=xyz');
	});

	it('envia e-mail de verificação via API HTTPS do Brevo com remetente estruturado e timeout', async () => {
		const servico = new EmailServico(configuracaoMock);

		await servico.enviarVerificacao(
			'aluno@estudante.ifto.edu.br',
			'Aluno IFTO',
			'https://agendaja.example/verificar-email?token=123',
		);

		expect(fetchMock).toHaveBeenCalledTimes(1);
		const [url, opcoes] = fetchMock.mock.calls[0] as [string, RequestInit];
		expect(url).toBe('https://api.brevo.com/v3/smtp/email');
		expect(opcoes.method).toBe('POST');
		expect(opcoes.signal).toBeInstanceOf(AbortSignal);
		expect(opcoes.headers).toEqual(
			expect.objectContaining({
				'api-key': 'xkeysib-teste',
				'content-type': 'application/json',
			}),
		);

		const corpo = JSON.parse(String(opcoes.body)) as {
			sender: { name?: string; email: string };
			to: Array<{ email: string; name?: string }>;
			subject: string;
			htmlContent: string;
		};
		expect(corpo.sender).toEqual({
			name: 'AgendaJá',
			email: 'sistema@estudante.ifto.edu.br',
		});
		expect(corpo.to).toEqual([
			{ email: 'aluno@estudante.ifto.edu.br', name: 'Aluno IFTO' },
		]);
		expect(corpo.subject).toBe('Confirme seu e-mail no AgendaJá');
		expect(corpo.htmlContent).toContain('Aluno IFTO');
	});

	it('lança ServiceUnavailableException e registra log quando a API do Brevo retorna erro HTTP', async () => {
		fetchMock.mockResolvedValueOnce(
			new Response(JSON.stringify({ message: 'unauthorized' }), {
				status: 401,
			}),
		);
		const servico = new EmailServico(configuracaoMock);

		await expect(
			servico.enviarRecuperacao(
				'aluno@estudante.ifto.edu.br',
				'Aluno IFTO',
				'https://agendaja.example/recuperar-senha?token=123',
			),
		).rejects.toBeInstanceOf(ServiceUnavailableException);
		expect(Logger.prototype.error).toHaveBeenCalledTimes(1);
	});

	it('lança ServiceUnavailableException e registra log quando ocorre erro de rede ou timeout', async () => {
		fetchMock.mockRejectedValueOnce(new DOMException('The operation timed out', 'TimeoutError'));
		const servico = new EmailServico(configuracaoMock);

		await expect(
			servico.enviarVerificacao(
				'aluno@estudante.ifto.edu.br',
				'Aluno IFTO',
				'https://agendaja.example/verificar-email?token=123',
			),
		).rejects.toBeInstanceOf(ServiceUnavailableException);
		expect(Logger.prototype.error).toHaveBeenCalledTimes(1);
	});

	it('valida regras estritas de produção em configuracao.schema (HTTPS, Brevo, SSL banco e segredos JWT distintos)', () => {
		const baseProducao = {
			NODE_ENV: 'production',
			DATABASE_URL:
				'postgresql://usuario:senha@aws-0-sa-east-1.pooler.supabase.com:6543/postgres',
			PORTA_SERVIDOR: '3000',
			URL_APLICATIVO: 'https://agendaja.vercel.app',
			JWT_SEGREDO: 'segredo-acesso-producao-com-pelo-menos-32-chars',
			JWT_EXPIRACAO: '15m',
			JWT_REFRESH_SEGREDO: 'segredo-refresh-producao-com-pelo-menos-32-chars',
			JWT_REFRESH_EXPIRACAO: '7d',
			BREVO_API_KEY: 'xkeysib-producao',
			EMAIL_REMETENTE: 'AgendaJá <sistema@agendaja.com>',
		};

		expect(() => validarConfiguracao(baseProducao)).not.toThrow();

		expect(() =>
			validarConfiguracao({
				...baseProducao,
				BREVO_API_KEY: '',
			}),
		).toThrow();

		expect(() =>
			validarConfiguracao({
				...baseProducao,
				URL_APLICATIVO: 'http://agendaja.vercel.app',
			}),
		).toThrow();

		expect(() =>
			validarConfiguracao({
				...baseProducao,
				JWT_REFRESH_SEGREDO: baseProducao.JWT_SEGREDO,
			}),
		).toThrow();

		expect(() =>
			validarConfiguracao({
				...baseProducao,
				DATABASE_SSL: 'false',
			}),
		).toThrow();
	});
});
