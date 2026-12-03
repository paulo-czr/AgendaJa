import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { Reflector } from '@nestjs/core';
import {
	CABECALHO_CSRF,
	GuardaCsrfGuard,
	NOME_COOKIE_CSRF,
} from './guarda-csrf.guard';

interface OpcoesRequisicaoTeste {
	metodo: string;
	origem?: string;
	referer?: string;
	cookieCsrf?: string;
	cabecalhoCsrf?: string;
	ignorarToken?: boolean;
	ambiente?: 'development' | 'production' | 'test';
}

function criarContexto(opcoes: OpcoesRequisicaoTeste): {
	contexto: ExecutionContext;
	guarda: GuardaCsrfGuard;
} {
	const valoresConfig: Record<string, string> = {
		URL_APLICATIVO: 'https://agendaja.vercel.app',
		NODE_ENV: opcoes.ambiente ?? 'production',
	};

	const configuracao = {
		getOrThrow: jest.fn((chave: string) => valoresConfig[chave]),
		get: jest.fn((chave: string) => valoresConfig[chave]),
	} as unknown as ConfigService;

	const refletor = {
		getAllAndOverride: jest.fn().mockReturnValue(Boolean(opcoes.ignorarToken)),
	} as unknown as Reflector;

	const requisicao = {
		method: opcoes.metodo,
		headers: {
			...(opcoes.origem ? { origin: opcoes.origem } : {}),
			...(opcoes.referer ? { referer: opcoes.referer } : {}),
			...(opcoes.cabecalhoCsrf
				? { [CABECALHO_CSRF]: opcoes.cabecalhoCsrf }
				: {}),
		},
		cookies: opcoes.cookieCsrf
			? { [NOME_COOKIE_CSRF]: opcoes.cookieCsrf }
			: {},
	};

	const contexto = {
		getHandler: jest.fn(),
		getClass: jest.fn(),
		switchToHttp: () => ({
			getRequest: () => requisicao,
		}),
	} as unknown as ExecutionContext;

	return {
		contexto,
		guarda: new GuardaCsrfGuard(refletor, configuracao),
	};
}

const TOKEN_VALIDO = 'a'.repeat(64);

describe('GuardaCsrfGuard', () => {
	it('permite métodos seguros de leitura (GET, HEAD, OPTIONS) sem exigir token CSRF', () => {
		for (const metodo of ['GET', 'HEAD', 'OPTIONS']) {
			const { guarda, contexto } = criarContexto({ metodo });
			expect(guarda.canActivate(contexto)).toBe(true);
		}
	});

	it('bloqueia mutação com Origin divergente de URL_APLICATIVO', () => {
		const { guarda, contexto } = criarContexto({
			metodo: 'POST',
			origem: 'https://site-malicioso.example',
			cookieCsrf: TOKEN_VALIDO,
			cabecalhoCsrf: TOKEN_VALIDO,
		});

		expect(() => guarda.canActivate(contexto)).toThrow(ForbiddenException);
	});

	it('bloqueia mutação sem Origin e sem Referer em produção', () => {
		const { guarda, contexto } = criarContexto({
			metodo: 'POST',
			ambiente: 'production',
			cookieCsrf: TOKEN_VALIDO,
			cabecalhoCsrf: TOKEN_VALIDO,
		});

		expect(() => guarda.canActivate(contexto)).toThrow(ForbiddenException);
	});

	it('permite rota pública marcada com @IgnorarTokenCsrf quando a Origin é válida', () => {
		const { guarda, contexto } = criarContexto({
			metodo: 'POST',
			origem: 'https://agendaja.vercel.app',
			ignorarToken: true,
		});

		expect(guarda.canActivate(contexto)).toBe(true);
	});

	it('bloqueia até rota marcada com @IgnorarTokenCsrf quando a Origin é inválida', () => {
		const { guarda, contexto } = criarContexto({
			metodo: 'POST',
			origem: 'https://atacante.example',
			ignorarToken: true,
		});

		expect(() => guarda.canActivate(contexto)).toThrow(ForbiddenException);
	});

	it('bloqueia mutação autenticada quando falta cabeçalho X-CSRF-Token ou diverge do cookie', () => {
		const semCabecalho = criarContexto({
			metodo: 'POST',
			origem: 'https://agendaja.vercel.app',
			cookieCsrf: TOKEN_VALIDO,
		});
		expect(() => semCabecalho.guarda.canActivate(semCabecalho.contexto)).toThrow(
			ForbiddenException,
		);

		const divergente = criarContexto({
			metodo: 'PATCH',
			origem: 'https://agendaja.vercel.app',
			cookieCsrf: TOKEN_VALIDO,
			cabecalhoCsrf: 'b'.repeat(64),
		});
		expect(() => divergente.guarda.canActivate(divergente.contexto)).toThrow(
			ForbiddenException,
		);
	});

	it('permite mutação legítima com Origin válida (ou Referer válido) e Double Submit Cookie íntegro', () => {
		const comOrigin = criarContexto({
			metodo: 'POST',
			origem: 'https://agendaja.vercel.app',
			cookieCsrf: TOKEN_VALIDO,
			cabecalhoCsrf: TOKEN_VALIDO,
		});
		expect(comOrigin.guarda.canActivate(comOrigin.contexto)).toBe(true);

		const comReferer = criarContexto({
			metodo: 'DELETE',
			referer: 'https://agendaja.vercel.app/servicos',
			cookieCsrf: TOKEN_VALIDO,
			cabecalhoCsrf: TOKEN_VALIDO,
		});
		expect(comReferer.guarda.canActivate(comReferer.contexto)).toBe(true);
	});
});
