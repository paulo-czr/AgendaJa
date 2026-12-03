import { SetMetadata } from '@nestjs/common';

export const CHAVE_IGNORAR_TOKEN_CSRF = 'ignorar_token_csrf';

/**
 * Isenta rotas públicas de entrada (ainda sem sessão estabelecida) da comparação
 * do cookie/cabeçalho CSRF, mantendo obrigatória a validação estrita de Origin/Referer.
 */
export const IgnorarTokenCsrf = () =>
	SetMetadata(CHAVE_IGNORAR_TOKEN_CSRF, true);
