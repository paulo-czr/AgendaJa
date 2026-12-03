import {
	Injectable,
	Logger,
	ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { render } from '@react-email/render';
import { VerificacaoEmail } from './templates/verificacao-email';
import { RecuperacaoSenha } from './templates/recuperacao-senha';

const URL_API_BREVO = 'https://api.brevo.com/v3/smtp/email';
const TEMPO_LIMITE_ENVIO_MS = 10_000;
const REGEX_REMETENTE_COM_NOME = /^([^<>]+)<([^<>]+@[^<>]+)>$/;

interface RemetenteBrevo {
	name?: string;
	email: string;
}

interface ParametrosEnvio {
	paraEmail: string;
	paraNome: string;
	assunto: string;
	html: string;
	mensagemErro: string;
}

function extrairRemetente(remetenteBruto: string): RemetenteBrevo {
	const correspondencia = REGEX_REMETENTE_COM_NOME.exec(remetenteBruto.trim());
	if (!correspondencia) {
		return { email: remetenteBruto.trim() };
	}

	const nome = correspondencia[1].trim();
	const email = correspondencia[2].trim();

	return nome ? { name: nome, email } : { email };
}

@Injectable()
export class EmailServico {
	private readonly registrador = new Logger(EmailServico.name);
	private readonly chaveApi: string;
	private readonly remetente: RemetenteBrevo;

	constructor(private readonly configuracao: ConfigService) {
		this.chaveApi = this.configuracao.getOrThrow<string>('BREVO_API_KEY');
		this.remetente = extrairRemetente(
			this.configuracao.getOrThrow<string>('EMAIL_REMETENTE'),
		);
	}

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

		await this.enviarViaBrevo({
			paraEmail: email,
			paraNome: nome,
			assunto: 'Confirme seu e-mail no AgendaJá',
			html,
			mensagemErro: 'Não foi possível enviar o e-mail de verificação.',
		});
	}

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

		await this.enviarViaBrevo({
			paraEmail: email,
			paraNome: nome,
			assunto: 'Redefina sua senha do AgendaJá',
			html,
			mensagemErro: 'Não foi possível enviar o e-mail de recuperação.',
		});
	}

	private async enviarViaBrevo(parametros: ParametrosEnvio): Promise<void> {
		try {
			const resposta = await fetch(URL_API_BREVO, {
				method: 'POST',
				headers: {
					accept: 'application/json',
					'content-type': 'application/json',
					'api-key': this.chaveApi,
				},
				body: JSON.stringify({
					sender: this.remetente,
					to: [
						{
							email: parametros.paraEmail,
							name: parametros.paraNome,
						},
					],
					subject: parametros.assunto,
					htmlContent: parametros.html,
				}),
				signal: AbortSignal.timeout(TEMPO_LIMITE_ENVIO_MS),
			});

			if (!resposta.ok) {
				const detalhe = await resposta.text().catch(() => '');
				this.registrador.error(
					`Falha ao enviar e-mail via Brevo (HTTP ${resposta.status}): ${detalhe || resposta.statusText}`,
				);
				throw new ServiceUnavailableException(parametros.mensagemErro);
			}
		} catch (erro) {
			if (erro instanceof ServiceUnavailableException) {
				throw erro;
			}

			const motivo = erro instanceof Error ? erro.message : String(erro);
			this.registrador.error(
				`Erro de comunicação ao enviar e-mail via Brevo: ${motivo}`,
			);
			throw new ServiceUnavailableException(parametros.mensagemErro);
		}
	}
}
