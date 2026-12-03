import {
	Injectable,
	Logger,
	ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { render } from '@react-email/render';
import { VerificacaoEmail } from './templates/verificacao-email';
import { RecuperacaoSenha } from './templates/recuperacao-senha';

const TEMPO_LIMITE_ENVIO_MS = 15_000;
const REGEX_REMETENTE_COM_NOME = /^([^<>]+)<([^<>]+@[^<>]+)>$/;

interface ParametrosEnvio {
	paraEmail: string;
	assunto: string;
	html: string;
	mensagemErro: string;
}

interface RespostaAppsScript {
	ok?: boolean;
	erro?: string;
}

function extrairNomeRemetente(remetenteBruto: string): string {
	const correspondencia = REGEX_REMETENTE_COM_NOME.exec(remetenteBruto.trim());
	const nome = correspondencia?.[1]?.trim();

	return nome || 'AgendaJá';
}

/**
 * Serviço responsável pelo disparo de e-mails transacionais da plataforma
 * através de um Web App do Google Apps Script sobre HTTPS.
 */
@Injectable()
export class EmailServico {
	private readonly registrador = new Logger(EmailServico.name);
	private readonly urlWebhook: string;
	private readonly tokenSecreto: string;
	private readonly nomeRemetente: string;

	constructor(private readonly configuracao: ConfigService) {
		this.urlWebhook = this.configuracao.getOrThrow<string>('APPS_SCRIPT_URL');
		this.tokenSecreto =
			this.configuracao.getOrThrow<string>('APPS_SCRIPT_TOKEN');
		this.nomeRemetente = extrairNomeRemetente(
			this.configuracao.getOrThrow<string>('EMAIL_REMETENTE'),
		);
	}

	/**
	 * Envia o e-mail de confirmação de cadastro contendo o link com token temporário.
	 *
	 * @throws {ServiceUnavailableException} Se o Web App do Google Apps Script falhar ou exceder o tempo limite.
	 */
	async enviarVerificacao(
		email: string,
		nome: string,
		link: string,
	): Promise<void> {
		const html = await render(
			VerificacaoEmail({
				nomeUsuario: nome,
				linkVerificacao: link,
			}),
		);

		await this.enviarViaAppsScript({
			paraEmail: email,
			assunto: 'Confirme seu e-mail no AgendaJá',
			html,
			mensagemErro: 'Não foi possível enviar o e-mail de verificação.',
		});
	}

	/**
	 * Envia o e-mail de redefinição de senha contendo o link de recuperação.
	 *
	 * @throws {ServiceUnavailableException} Se o Web App do Google Apps Script falhar ou exceder o tempo limite.
	 */
	async enviarRecuperacao(
		email: string,
		nome: string,
		link: string,
	): Promise<void> {
		const html = await render(
			RecuperacaoSenha({
				nomeUsuario: nome,
				linkRecuperacao: link,
			}),
		);

		await this.enviarViaAppsScript({
			paraEmail: email,
			assunto: 'Redefina sua senha do AgendaJá',
			html,
			mensagemErro: 'Não foi possível enviar o e-mail de recuperação.',
		});
	}

	private async enviarViaAppsScript(parametros: ParametrosEnvio): Promise<void> {
		try {
			// O envio trafega via HTTPS (porta 443) porque hospedagens gratuitas como o Render
			// bloqueiam conexões SMTP de saída (portas 25, 465 e 587).
			const resposta = await fetch(this.urlWebhook, {
				method: 'POST',
				headers: {
					'content-type': 'application/json',
				},
				body: JSON.stringify({
					token: this.tokenSecreto,
					para: parametros.paraEmail,
					assunto: parametros.assunto,
					html: parametros.html,
					nomeRemetente: this.nomeRemetente,
				}),
				redirect: 'follow',
				signal: AbortSignal.timeout(TEMPO_LIMITE_ENVIO_MS),
			});

			const textoResposta = await resposta.text().catch(() => '');

			if (!resposta.ok) {
				this.registrador.error(
					`Falha HTTP ao acionar Google Apps Script (${resposta.status}): ${textoResposta || resposta.statusText}`,
				);
				throw new ServiceUnavailableException(parametros.mensagemErro);
			}

			// O ContentService do Google Apps Script sempre responde com HTTP 200;
			// o sucesso ou erro real da execução vem serializado no corpo JSON.
			let dados: RespostaAppsScript;
			try {
				dados = JSON.parse(textoResposta) as RespostaAppsScript;
			} catch {
				this.registrador.error(
					`Resposta inesperada (não JSON) do Google Apps Script: ${textoResposta.slice(0, 200)}`,
				);
				throw new ServiceUnavailableException(parametros.mensagemErro);
			}

			if (!dados.ok) {
				this.registrador.error(
					`Google Apps Script recusou o envio: ${dados.erro ?? 'erro não informado'}`,
				);
				throw new ServiceUnavailableException(parametros.mensagemErro);
			}
		} catch (erro) {
			if (erro instanceof ServiceUnavailableException) {
				throw erro;
			}

			const motivo = erro instanceof Error ? erro.message : String(erro);
			this.registrador.error(
				`Erro de comunicação ao enviar e-mail via Google Apps Script: ${motivo}`,
			);
			throw new ServiceUnavailableException(parametros.mensagemErro);
		}
	}
}
