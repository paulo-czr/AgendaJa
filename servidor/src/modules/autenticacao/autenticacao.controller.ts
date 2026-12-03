import {
	Body,
	Controller,
	Get,
	Patch,
	Post,
	Req,
	Res,
	UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';
import { randomBytes } from 'node:crypto';
import { ZodSerializerDto } from 'nestjs-zod';
import type { Request, Response } from 'express';
import { IgnorarTokenCsrf } from '../../common/decoradores/ignorar-csrf.decorator';
import { Papeis } from '../../common/decoradores/papeis.decorator';
import { GuardaAutenticacao } from '../../common/guardas/guarda-autenticacao.guard';
import {
	CABECALHO_CSRF_RESPOSTA,
	NOME_COOKIE_CSRF,
} from '../../common/guardas/guarda-csrf.guard';
import { GuardaPapeis } from '../../common/guardas/guarda-papeis.guard';
import { UsuarioAtual } from '../../common/decoradores/usuario-atual.decorator';
import type { UsuarioAutenticado } from '../../common/tipos/usuario-autenticado.interface';
import {
	AutenticacaoServico,
	type UsuarioPublico,
} from './autenticacao.service';
import { CadastrarDto } from './dtos/cadastrar.dto';
import { EntrarDto } from './dtos/entrar.dto';
import {
	ReenviarVerificacaoDto,
	VerificarEmailDto,
} from './dtos/verificar-email.dto';
import {
	RedefinirSenhaDto,
	SolicitarRecuperacaoSenhaDto,
} from './dtos/recuperar-senha.dto';
import {
	RespostaCsrfDto,
	RespostaMensagemDto,
	RespostaSessaoDto,
	UsuarioPublicoDto,
} from './dtos/respostas.dto';

const COOKIE_ACESSO = 'token_acesso';
const COOKIE_ATUALIZACAO = 'token_atualizacao';
const DURACAO_ACESSO_MS = 15 * 60 * 1000;
const DURACAO_ATUALIZACAO_MS = 7 * 24 * 60 * 60 * 1000;

@Controller('autenticacao')
export class AutenticacaoControlador {
	constructor(
		private readonly autenticacao: AutenticacaoServico,
		private readonly configuracao: ConfigService,
	) {}

	@Get('csrf-token')
	@Throttle({ default: { limit: 30, ttl: 60_000 } })
	@ZodSerializerDto(RespostaCsrfDto)
	obterTokenCsrf(
		@Req() requisicao: Request,
		@Res({ passthrough: true }) resposta: Response,
	): { csrfToken: string } {
		const existente: unknown = requisicao.cookies?.[NOME_COOKIE_CSRF];
		const tokenValido =
			typeof existente === 'string' &&
			/^[a-f0-9]{64}$/i.test(existente)
				? existente
				: this.gerarTokenCsrf();

		this.gravarCookieCsrf(resposta, tokenValido);
		return { csrfToken: tokenValido };
	}

	@Post('cadastrar')
	@IgnorarTokenCsrf()
	@Throttle({ default: { limit: 5, ttl: 60_000 } })
	@ZodSerializerDto(RespostaMensagemDto)
	cadastrar(@Body() dados: CadastrarDto) {
		return this.autenticacao.cadastrar(dados);
	}

	@Post('verificar-email')
	@IgnorarTokenCsrf()
	@Throttle({ default: { limit: 10, ttl: 60_000 } })
	@ZodSerializerDto(RespostaMensagemDto)
	verificarEmail(@Body() dados: VerificarEmailDto) {
		return this.autenticacao.verificarEmail(dados.token);
	}

	@Post('reenviar-verificacao')
	@IgnorarTokenCsrf()
	@Throttle({ default: { limit: 3, ttl: 60_000 } })
	@ZodSerializerDto(RespostaMensagemDto)
	reenviarVerificacao(@Body() dados: ReenviarVerificacaoDto) {
		return this.autenticacao.reenviarVerificacao(dados.email);
	}

	@Post('entrar')
	@IgnorarTokenCsrf()
	@Throttle({ default: { limit: 5, ttl: 60_000 } })
	@ZodSerializerDto(RespostaSessaoDto)
	async entrar(
		@Body() dados: EntrarDto,
		@Res({ passthrough: true }) resposta: Response,
	): Promise<{ usuario: UsuarioPublico }> {
		const sessao = await this.autenticacao.entrar(dados);
		this.gravarCookies(resposta, sessao.tokenAcesso, sessao.tokenAtualizacao);

		return { usuario: sessao.usuario };
	}

	@Post('renovar')
	@Throttle({ default: { limit: 20, ttl: 60_000 } })
	@ZodSerializerDto(RespostaSessaoDto)
	async renovar(
		@Req() requisicao: Request,
		@Res({ passthrough: true }) resposta: Response,
	): Promise<{ usuario: UsuarioPublico }> {
		const sessao = await this.autenticacao.renovar(
			requisicao.cookies?.[COOKIE_ATUALIZACAO],
		);
		this.gravarCookies(resposta, sessao.tokenAcesso, sessao.tokenAtualizacao);

		return { usuario: sessao.usuario };
	}

	@Post('sair')
	@Throttle({ default: { limit: 20, ttl: 60_000 } })
	@ZodSerializerDto(RespostaMensagemDto)
	async sair(
		@Req() requisicao: Request,
		@Res({ passthrough: true }) resposta: Response,
	): Promise<{ mensagem: string }> {
		await this.autenticacao.sair(requisicao.cookies?.[COOKIE_ATUALIZACAO]);
		const opcoesSessao = this.opcoesCookieSessao();
		const opcoesBase = this.opcoesCookieBase();

		resposta.clearCookie(COOKIE_ACESSO, { ...opcoesSessao, path: '/' });
		resposta.clearCookie(COOKIE_ATUALIZACAO, { ...opcoesSessao, path: '/' });
		resposta.clearCookie(COOKIE_ATUALIZACAO, {
			...opcoesSessao,
			path: '/autenticacao',
		});
		resposta.clearCookie(NOME_COOKIE_CSRF, {
			...opcoesBase,
			httpOnly: false,
			path: '/',
		});

		return { mensagem: 'Sessão encerrada.' };
	}

	@Post('esqueci-senha')
	@IgnorarTokenCsrf()
	@Throttle({ default: { limit: 3, ttl: 60_000 } })
	@ZodSerializerDto(RespostaMensagemDto)
	esqueciSenha(@Body() dados: SolicitarRecuperacaoSenhaDto) {
		return this.autenticacao.solicitarRecuperacaoSenha(dados.email);
	}

	@Post('redefinir-senha')
	@IgnorarTokenCsrf()
	@Throttle({ default: { limit: 5, ttl: 60_000 } })
	@ZodSerializerDto(RespostaMensagemDto)
	redefinirSenha(@Body() dados: RedefinirSenhaDto) {
		return this.autenticacao.redefinirSenha(dados);
	}

	@Get('eu')
	@UseGuards(GuardaAutenticacao)
	@ZodSerializerDto(UsuarioPublicoDto)
	eu(
		@UsuarioAtual() usuario: UsuarioAutenticado,
		@Req() requisicao: Request,
		@Res({ passthrough: true }) resposta: Response,
	) {
		const existente: unknown = requisicao.cookies?.[NOME_COOKIE_CSRF];
		const tokenCsrf =
			typeof existente === 'string' && /^[a-f0-9]{64}$/i.test(existente)
				? existente
				: this.gerarTokenCsrf();
		this.gravarCookieCsrf(resposta, tokenCsrf);

		return this.autenticacao.buscarUsuarioAtual(usuario);
	}

	@Patch('converter-para-cliente')
	@UseGuards(GuardaAutenticacao, GuardaPapeis)
	@Papeis('prestador')
	@ZodSerializerDto(RespostaSessaoDto)
	async converterParaCliente(
		@UsuarioAtual() usuario: UsuarioAutenticado,
		@Res({ passthrough: true }) resposta: Response,
	): Promise<{ usuario: UsuarioPublico }> {
		const sessao = await this.autenticacao.converterParaCliente(usuario.id);
		this.gravarCookies(resposta, sessao.tokenAcesso, sessao.tokenAtualizacao);

		return { usuario: sessao.usuario };
	}

	private gravarCookies(
		resposta: Response,
		tokenAcesso: string,
		tokenAtualizacao: string,
	): void {
		const opcoesSessao = this.opcoesCookieSessao();
		resposta.cookie(COOKIE_ACESSO, tokenAcesso, {
			...opcoesSessao,
			path: '/',
			maxAge: DURACAO_ACESSO_MS,
		});
		resposta.cookie(COOKIE_ATUALIZACAO, tokenAtualizacao, {
			...opcoesSessao,
			path: '/',
			maxAge: DURACAO_ATUALIZACAO_MS,
		});
		this.gravarCookieCsrf(resposta, this.gerarTokenCsrf());
	}

	private gravarCookieCsrf(resposta: Response, tokenCsrf: string): void {
		resposta.cookie(NOME_COOKIE_CSRF, tokenCsrf, {
			...this.opcoesCookieBase(),
			httpOnly: false,
			path: '/',
			maxAge: DURACAO_ATUALIZACAO_MS,
		});
		resposta.setHeader(CABECALHO_CSRF_RESPOSTA, tokenCsrf);
	}

	private opcoesCookieSessao() {
		return {
			...this.opcoesCookieBase(),
			httpOnly: true,
		};
	}

	private opcoesCookieBase() {
		const emProducao =
			this.configuracao.get<string>('NODE_ENV') === 'production';
		const sameSite =
			this.configuracao.get<'lax' | 'strict' | 'none'>('COOKIE_SAME_SITE') ??
			'lax';

		return {
			secure: emProducao,
			sameSite,
		};
	}

	private gerarTokenCsrf(): string {
		return randomBytes(32).toString('hex');
	}
}
