import {
	CanActivate,
	ExecutionContext,
	ForbiddenException,
	Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';
import { CHAVE_IGNORAR_TOKEN_CSRF } from '../decoradores/ignorar-csrf.decorator';

export const NOME_COOKIE_CSRF = 'csrf_token';
export const CABECALHO_CSRF = 'x-csrf-token';
export const CABECALHO_CSRF_RESPOSTA = 'X-CSRF-Token';

const METODOS_LEITURA_SEGUROS = new Set(['GET', 'HEAD', 'OPTIONS']);

@Injectable()
export class GuardaCsrfGuard implements CanActivate {
	constructor(
		private readonly refletor: Reflector,
		private readonly configuracao: ConfigService,
	) {}

	canActivate(contexto: ExecutionContext): boolean {
		const requisicao = contexto.switchToHttp().getRequest<Request>();
		const metodo = requisicao.method.toUpperCase();

		if (METODOS_LEITURA_SEGUROS.has(metodo)) {
			return true;
		}

		this.validarOrigem(requisicao);

		const ignorarTokenCsrf = this.refletor.getAllAndOverride<boolean>(
			CHAVE_IGNORAR_TOKEN_CSRF,
			[contexto.getHandler(), contexto.getClass()],
		);

		if (ignorarTokenCsrf) {
			return true;
		}

		this.validarTokenDuploEnvio(requisicao);
		return true;
	}

	private validarOrigem(requisicao: Request): void {
		const urlAplicativo = this.configuracao.getOrThrow<string>('URL_APLICATIVO');
		const origemEsperada = this.extrairOrigem(urlAplicativo);
		const emProducao =
			this.configuracao.get<string>('NODE_ENV') === 'production';

		const cabecalhoOrigin = requisicao.headers.origin;
		const cabecalhoReferer = requisicao.headers.referer;

		let origemRecebida: string | null = null;

		if (typeof cabecalhoOrigin === 'string' && cabecalhoOrigin.trim() !== '') {
			origemRecebida = this.extrairOrigem(cabecalhoOrigin);
		} else if (
			typeof cabecalhoReferer === 'string' &&
			cabecalhoReferer.trim() !== ''
		) {
			origemRecebida = this.extrairOrigem(cabecalhoReferer);
		}

		if (!origemRecebida) {
			if (emProducao) {
				throw new ForbiddenException(
					'Origem da requisição ausente ou não permitida.',
				);
			}
			return;
		}

		if (origemRecebida !== origemEsperada) {
			throw new ForbiddenException('Origem da requisição não permitida.');
		}
	}

	private validarTokenDuploEnvio(requisicao: Request): void {
		const tokenCookie: unknown = requisicao.cookies?.[NOME_COOKIE_CSRF];
		const valorCabecalho = requisicao.headers[CABECALHO_CSRF];
		const tokenCabecalho =
			typeof valorCabecalho === 'string' ? valorCabecalho.trim() : undefined;

		if (
			typeof tokenCookie !== 'string' ||
			!tokenCabecalho ||
			tokenCookie.length < 32 ||
			tokenCookie.length > 128
		) {
			throw new ForbiddenException('Token CSRF ausente ou inválido.');
		}

		const bufferCookie = Buffer.from(tokenCookie, 'utf8');
		const bufferCabecalho = Buffer.from(tokenCabecalho, 'utf8');

		if (
			bufferCookie.byteLength !== bufferCabecalho.byteLength ||
			!timingSafeEqual(bufferCookie, bufferCabecalho)
		) {
			throw new ForbiddenException('Token CSRF ausente ou inválido.');
		}
	}

	private extrairOrigem(urlTexto: string): string {
		try {
			return new URL(urlTexto).origin;
		} catch {
			throw new ForbiddenException('Origem da requisição inválida.');
		}
	}
}
