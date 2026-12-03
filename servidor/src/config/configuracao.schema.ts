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
		SMTP_HOST: z.string().trim().min(1),
		SMTP_PORTA: z.coerce.number().int().positive().default(587),
		SMTP_SEGURO: z
			.enum(['true', 'false'])
			.default('false')
			.transform((valor) => valor === 'true'),
		SMTP_EXIGIR_TLS: z
			.enum(['true', 'false'])
			.default('true')
			.transform((valor) => valor === 'true'),
		SMTP_USUARIO: z.string().trim().min(1),
		SMTP_SENHA: z.string().min(1),
		SMTP_REMETENTE: z
			.string()
			.refine(
				(valor) => REGEX_REMETENTE_EMAIL.test(valor),
				'SMTP_REMETENTE precisa ser um e-mail ou nome seguido de um e-mail.',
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

		if (dados.SMTP_PORTA === 25 || (!dados.SMTP_SEGURO && !dados.SMTP_EXIGIR_TLS)) {
			contexto.addIssue({
				code: z.ZodIssueCode.custom,
				path: ['SMTP_EXIGIR_TLS'],
				message:
					'Em produção, o transporte SMTP deve exigir TLS implícito (SMTP_SEGURO=true) ou STARTTLS obrigatório (SMTP_EXIGIR_TLS=true, fora da porta 25).',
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
