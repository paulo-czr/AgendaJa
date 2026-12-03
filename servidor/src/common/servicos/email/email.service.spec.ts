import { Logger, ServiceUnavailableException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { render } from '@react-email/render';
import { createElement } from 'react';
import { validarConfiguracao } from '../../../config/configuracao.schema';
import { EmailServico } from './email.service';
import { RecuperacaoSenha } from './templates/recuperacao-senha';
import { VerificacaoEmail } from './templates/verificacao-email';

const URL_WEBHOOK_TESTE =
	'https://script.google.com/macros/s/implantacao-teste/exec';

describe('serviço e templates de e-mail', () => {
	let fetchMock: jest.SpyInstance;
	let configuracaoMock: ConfigService;

	beforeEach(() => {
		fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValue(
			new Response(JSON.stringify({ ok: true }), {
				status: 200,
				headers: { 'content-type': 'application/json' },
			}),
		);

		jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

		const valoresConfiguracao: Record<string, unknown> = {
			APPS_SCRIPT_URL: URL_WEBHOOK_TESTE,
			APPS_SCRIPT_TOKEN: 'token-secreto-apps-script',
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

	it('envia e-mail de verificação via Google Apps Script com token, remetente e timeout', async () => {
		const servico = new EmailServico(configuracaoMock);

		await servico.enviarVerificacao(
			'aluno@estudante.ifto.edu.br',
			'Aluno IFTO',
			'https://agendaja.example/verificar-email?token=123',
		);

		expect(fetchMock).toHaveBeenCalledTimes(1);
		const [url, opcoes] = fetchMock.mock.calls[0] as [string, RequestInit];
		expect(url).toBe(URL_WEBHOOK_TESTE);
		expect(opcoes.method).toBe('POST');
		expect(opcoes.redirect).toBe('follow');
		expect(opcoes.signal).toBeInstanceOf(AbortSignal);
		expect(opcoes.headers).toEqual(
			expect.objectContaining({
				'content-type': 'application/json',
			}),
		);

		const corpo = JSON.parse(String(opcoes.body)) as {
			token: string;
			para: string;
			assunto: string;
			html: string;
			nomeRemetente: string;
		};
		expect(corpo.token).toBe('token-secreto-apps-script');
		expect(corpo.para).toBe('aluno@estudante.ifto.edu.br');
		expect(corpo.assunto).toBe('Confirme seu e-mail no AgendaJá');
		expect(corpo.nomeRemetente).toBe('AgendaJá');
		expect(corpo.html).toContain('Aluno IFTO');
	});

	it('lança ServiceUnavailableException e registra log quando o Google Apps Script retorna ok: false', async () => {
		fetchMock.mockResolvedValueOnce(
			new Response(JSON.stringify({ ok: false, erro: 'Token inválido.' }), {
				status: 200,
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

	it('lança ServiceUnavailableException e registra log quando o Google Apps Script retorna erro HTTP ou resposta inválida', async () => {
		fetchMock.mockResolvedValueOnce(
			new Response('<html>Erro</html>', { status: 500 }),
		);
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

	it('lança ServiceUnavailableException e registra log quando ocorre erro de rede ou timeout', async () => {
		fetchMock.mockRejectedValueOnce(
			new DOMException('The operation timed out', 'TimeoutError'),
		);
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

	it('valida regras estritas de produção em configuracao.schema (HTTPS, Apps Script, SSL banco e segredos JWT distintos)', () => {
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
			APPS_SCRIPT_URL: URL_WEBHOOK_TESTE,
			APPS_SCRIPT_TOKEN: 'token-secreto-producao',
			EMAIL_REMETENTE: 'AgendaJá <sistema@agendaja.com>',
		};

		expect(() => validarConfiguracao(baseProducao)).not.toThrow();

		expect(() =>
			validarConfiguracao({
				...baseProducao,
				APPS_SCRIPT_URL: 'http://script.google.com/macros/s/abc/exec',
			}),
		).toThrow();

		expect(() =>
			validarConfiguracao({
				...baseProducao,
				APPS_SCRIPT_TOKEN: '',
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
