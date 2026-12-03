/**
 * Web App do Google Apps Script para disparo gratuito de e-mails transacionais
 * do AgendaJá usando a própria conta Google do remetente via HTTPS.
 *
 * Configuração nas Propriedades do Script (Configurações do projeto > Propriedades do script):
 * - Chave: `TOKEN_SECRETO` -> Mesmo valor configurado em `APPS_SCRIPT_TOKEN` no backend.
 */

/**
 * Recebe requisições POST em JSON da API do AgendaJá e dispara o e-mail via MailApp.
 *
 * @param {GoogleAppsScript.Events.DoPost} evento Requisição HTTP recebida pelo Web App.
 * @returns {GoogleAppsScript.Content.TextOutput} JSON `{ ok: true }` ou `{ ok: false, erro: string }`.
 */
function doPost(evento) {
	try {
		const corpo = JSON.parse(evento.postData.contents);
		const tokenConfigurado =
			PropertiesService.getScriptProperties().getProperty('TOKEN_SECRETO');

		if (!tokenConfigurado || corpo.token !== tokenConfigurado) {
			return responderJson({ ok: false, erro: 'Token inválido.' });
		}

		if (!corpo.para || !corpo.assunto || !corpo.html) {
			return responderJson({
				ok: false,
				erro: 'Campos obrigatórios ausentes (para, assunto, html).',
			});
		}

		MailApp.sendEmail({
			to: String(corpo.para),
			subject: String(corpo.assunto),
			htmlBody: String(corpo.html),
			name: corpo.nomeRemetente ? String(corpo.nomeRemetente) : 'AgendaJá',
		});

		return responderJson({ ok: true });
	} catch (erro) {
		return responderJson({
			ok: false,
			erro: erro instanceof Error ? erro.message : String(erro),
		});
	}
}

function responderJson(dados) {
	return ContentService.createTextOutput(JSON.stringify(dados)).setMimeType(
		ContentService.MimeType.JSON,
	);
}
