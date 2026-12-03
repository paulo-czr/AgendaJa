import { z } from 'zod';

const REGEX_REMETENTE_EMAIL =
	/^(?:[^<>]+<[^<>]+@[^<>]+>|[^@\s]+@[^@\s]+\.[^@\s]+)$/;

export const configuracaoAmbienteSchema = z
	.object({
		NODE_ENV: z
			.enum(['development', 'test', 'production'])
			.default('development'),
		DATABASE_URL: z
			.string()
			.url()
			.refine(
				(valor) =>
					valor.startsWith('postgres://') ||
					valor.startsWith('postgresql://'),
				{ message: 'DATABASE_URL precisa apontar para PostgreSQL.' },
			),
		DATABASE_SSL: z
			.enum(['true', 'false'])
			.optional()
			.transform((valor) =>
				valor === undefined ? undefined : valor === 'true',
			),
		DATABASE_SSL_VERIFICAR_CERTIFICADO: z
			.enum(['true', 'false'])
			.default('true')
			.transform((valor) => valor === 'true'),
		PORTA_SERVIDOR: z.coerce.number().int().positive().default(3000),
		URL_APLICATIVO: z.string().url(),
		COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),
		JWT_SEGREDO: z.string().min(32),
		JWT_EXPIRACAO: z.literal('15m'),
		JWT_REFRESH_SEGREDO: z.string().min(32),
		JWT_REFRESH_EXPIRACAO: z.literal('7d'),
		APPS_SCRIPT_URL: z
			.string()
			.trim()
			.url()
			.refine(
				(valor) => valor.startsWith('https://'),
				'APPS_SCRIPT_URL deve utilizar HTTPS.',
			),
		APPS_SCRIPT_TOKEN: z.string().trim().min(1),
		EMAIL_REMETENTE: z
			.string()
			.trim()
			.refine(
				(valor) => REGEX_REMETENTE_EMAIL.test(valor),
				'EMAIL_REMETENTE precisa ser um e-mail ou nome seguido de um e-mail.',
			),
	})
	.passthrough()
	.superRefine((dados, contexto) => {
		if (dados.COOKIE_SAME_SITE === 'none' && dados.NODE_ENV !== 'production') {
			contexto.addIssue({
				code: z.ZodIssueCode.custom,
				path: ['COOKIE_SAME_SITE'],
				message:
					'COOKIE_SAME_SITE="none" exige NODE_ENV="production" com cookies Secure.',
			});
		}

		if (dados.NODE_ENV !== 'production') {
			return;
		}

		if (!dados.URL_APLICATIVO.startsWith('https://')) {
			contexto.addIssue({
				code: z.ZodIssueCode.custom,
				path: ['URL_APLICATIVO'],
				message: 'Em produção, URL_APLICATIVO deve utilizar HTTPS.',
			});
		}

		if (dados.JWT_SEGREDO === dados.JWT_REFRESH_SEGREDO) {
			contexto.addIssue({
				code: z.ZodIssueCode.custom,
				path: ['JWT_REFRESH_SEGREDO'],
				message:
					'Em produção, JWT_SEGREDO e JWT_REFRESH_SEGREDO devem ser distintos.',
			});
		}

		if (
			dados.DATABASE_SSL === false ||
			/[?&]sslmode=disable(?:&|$)/i.test(dados.DATABASE_URL)
		) {
			contexto.addIssue({
				code: z.ZodIssueCode.custom,
				path: ['DATABASE_SSL'],
				message:
					'Em produção, a conexão PostgreSQL deve utilizar TLS (DATABASE_SSL não pode ser false nem sslmode=disable).',
			});
		}
	});

export function validarConfiguracao(
	ambiente: Record<string, unknown>,
): Record<string, unknown> {
	return configuracaoAmbienteSchema.parse(ambiente);
}
