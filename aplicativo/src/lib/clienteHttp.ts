import axios, {
	type InternalAxiosRequestConfig,
	type AxiosError,
} from 'axios';

interface ConfiguracaoComSeguranca extends InternalAxiosRequestConfig {
	tentouRenovar?: boolean;
	tentouCsrf?: boolean;
}

const NOME_COOKIE_CSRF = 'csrf_token';
const CABECALHO_CSRF = 'X-CSRF-Token';
const METODOS_MUTAVEIS = new Set(['post', 'put', 'patch', 'delete']);
const ROTAS_PUBLICAS_SEM_CSRF = [
	'/autenticacao/entrar',
	'/autenticacao/cadastrar',
	'/autenticacao/verificar-email',
	'/autenticacao/reenviar-verificacao',
	'/autenticacao/esqueci-senha',
	'/autenticacao/redefinir-senha',
];

const clienteHttp = axios.create({
	baseURL: import.meta.env.VITE_API_URL,
	withCredentials: true,
	headers: { 'Content-Type': 'application/json' },
});

let tokenCsrfMemoria: string | null = null;
let obtencaoCsrfEmAndamento: Promise<string> | null = null;
let renovacaoEmAndamento: Promise<void> | null = null;

function lerCookieCsrf(): string | null {
	if (typeof document === 'undefined' || !document.cookie) {
		return null;
	}

	const prefixo = `${NOME_COOKIE_CSRF}=`;
	for (const parte of document.cookie.split(';')) {
		const item = parte.trim();
		if (item.startsWith(prefixo)) {
			const valor = decodeURIComponent(item.slice(prefixo.length));
			return valor || null;
		}
	}

	return null;
}

function ehRotaPublicaSemCsrf(rota: string): boolean {
	return ROTAS_PUBLICAS_SEM_CSRF.some((prefixo) => rota.startsWith(prefixo));
}

async function obterOuSolicitarTokenCsrf(forcar = false): Promise<string> {
	if (!forcar) {
		const existente = lerCookieCsrf() ?? tokenCsrfMemoria;
		if (existente) {
			return existente;
		}
	}

	obtencaoCsrfEmAndamento ??= clienteHttp
		.get<{ csrfToken: string }>('/autenticacao/csrf-token')
		.then((resposta) => {
			tokenCsrfMemoria = resposta.data.csrfToken;
			return resposta.data.csrfToken;
		})
		.finally(() => {
			obtencaoCsrfEmAndamento = null;
		});

	return obtencaoCsrfEmAndamento;
}

clienteHttp.interceptors.request.use(async (configuracao) => {
	const metodo = (configuracao.method ?? 'get').toLowerCase();
	if (!METODOS_MUTAVEIS.has(metodo)) {
		return configuracao;
	}

	const rota = configuracao.url ?? '';
	const tokenExistente = lerCookieCsrf() ?? tokenCsrfMemoria;

	if (tokenExistente) {
		configuracao.headers.set(CABECALHO_CSRF, tokenExistente);
		return configuracao;
	}

	if (!ehRotaPublicaSemCsrf(rota)) {
		const novoToken = await obterOuSolicitarTokenCsrf();
		configuracao.headers.set(CABECALHO_CSRF, novoToken);
	}

	return configuracao;
});

clienteHttp.interceptors.response.use(
	(resposta) => {
		const rota = resposta.config.url ?? '';
		const cabecalhoToken = resposta.headers['x-csrf-token'];

		if (rota.startsWith('/autenticacao/sair')) {
			tokenCsrfMemoria = null;
		} else if (typeof cabecalhoToken === 'string' && cabecalhoToken) {
			tokenCsrfMemoria = cabecalhoToken;
		}

		return resposta;
	},
	async (erro: AxiosError) => {
		const configuracao = erro.config as ConfiguracaoComSeguranca | undefined;
		const rota = configuracao?.url ?? '';
		const metodo = (configuracao?.method ?? 'get').toLowerCase();

		if (
			erro.response?.status === 403 &&
			configuracao &&
			!configuracao.tentouCsrf &&
			METODOS_MUTAVEIS.has(metodo) &&
			!ehRotaPublicaSemCsrf(rota)
		) {
			configuracao.tentouCsrf = true;
			try {
				const novoToken = await obterOuSolicitarTokenCsrf(true);
				configuracao.headers.set(CABECALHO_CSRF, novoToken);
				return await clienteHttp(configuracao);
			} catch (erroCsrf) {
				return Promise.reject(erroCsrf);
			}
		}

		const rotaDeAutenticacao =
			ehRotaPublicaSemCsrf(rota) || rota.startsWith('/autenticacao/renovar');

		if (
			erro.response?.status !== 401 ||
			!configuracao ||
			configuracao.tentouRenovar ||
			rotaDeAutenticacao
		) {
			return Promise.reject(erro);
		}

		configuracao.tentouRenovar = true;
		renovacaoEmAndamento ??= clienteHttp
			.post('/autenticacao/renovar')
			.then(() => undefined)
			.finally(() => {
				renovacaoEmAndamento = null;
			});

		try {
			await renovacaoEmAndamento;
			return await clienteHttp(configuracao);
		} catch (erroRenovacao) {
			return Promise.reject(erroRenovacao);
		}
	},
);

export default clienteHttp;
